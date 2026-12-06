from collections import defaultdict
from datetime import date, datetime, timedelta
from time import monotonic
from zoneinfo import ZoneInfo
from fastapi import FastAPI, HTTPException, Request, status, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import Optional
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from pathlib import Path
from secrets import token_urlsafe
from jinja2 import Environment, FileSystemLoader
from weasyprint import HTML
from .services.billing_service import (
    create_invoice as create_invoice_service,
    mark_invoice_as_paid,
)
from .services.database_Service import (
    deactivate_client,
    deactivate_employee,
    deactivate_person,
    deactivate_product,
    add_product_stock_entry,
    deactivate_service,
    find_client,
    find_employee,
    find_person,
    find_product,
    find_service,
    insert_appointment,
    list_active_appointments,
    list_client_appointments,
    list_active_employees,
    insert_appuser,
    insert_client,
    insert_emloyee,
    insert_product,
    insert_service,
    list_active_services,
    list_active_clients,
    list_invoices,
    get_app_user,
    find_invoice,
    update_invoice_status,
    list_all_services,
    list_products,
    update_client,
    update_employee,
    update_appointment,
    update_appointment_status,
    update_person,
    update_product,
    update_employee_contact,
    update_service,
    deactivate_appointment,
    create_public_appointment,
    list_public_appointments,
    list_public_employees,
    AppointmentConflictError,
    ClientDailyAppointmentError,
    find_client_by_dni,
    get_client_rewards,
    initialize_rewards,
    redeem_client_reward,
    list_reward_promotions,
    create_reward_promotion,
    update_reward_promotion,
    set_reward_promotion_status,
    create_client_account,
    login_client_account,
    login,
    get_app_user_password,
    change_app_user_password,
    get_dashboard_invoice_report,
    get_dashboard_invoice_summary,
)

from .services.password_service import hash_password
from .services.media_service import upload_image, upload_profile_image, delete_image
from .services.email_service import send_email

PERSON_NOT_FOUND = "Persona no encontrada"
EMPLOYEE_NOT_FOUND = "Empleado no encontrado"
CLIENT_NOT_FOUND = "Cliente no encontrado"

app= FastAPI()
BUSINESS_TIMEZONE = ZoneInfo("America/Guayaquil")
baseDir=Path(__file__).parent.parent
TEMPLATES_DIR = baseDir / "app/templates"
ASSETS_DIR = baseDir / "app/assets"

env = Environment(
    loader=FileSystemLoader(TEMPLATES_DIR)
)

class ServiceCreate(BaseModel):
    name: str
    duration: int
    price: float
    status: bool
    description: str = ""

class Service(ServiceCreate):
    serviceid: int
    img_url: Optional[str] = None


class ServiceUpdate(BaseModel):
    name: str = Field(min_length=1)
    duration: int = Field(gt=0)
    price: float = Field(ge=0)


class RewardPromotionCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=500)
    points_required: int = Field(gt=0)
    serviceid: Optional[int] = Field(default=None, gt=0)


class RewardPromotionUpdate(RewardPromotionCreate):
    active: bool = True


class RewardPromotionStatus(BaseModel):
    active: bool


class RewardRedeemRequest(BaseModel):
    promotionid: int = Field(gt=0)


class AdminPasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class ProductCreate(BaseModel):
    name: str = Field(min_length=1)
    code: str = Field(min_length=1)
    stock: str
    price: float = Field(ge=0)
    # created_at: str
    # status: str = Field(min_length=1)
    description: str = ""
    img_url: UploadFile

class ProductUpdate(BaseModel):
    name: str = Field(min_length=1)
    code: str = Field(min_length=1)
    price: float = Field(ge=0)
    description: str = ""
    update_by: int = Field(gt=0)


class ProductStockEntry(BaseModel):
    quantity: int = Field(gt=0)
    update_by: int = Field(gt=0)


class PersonUpdate(BaseModel):
    dni: str = Field(min_length=1)
    name: str = Field(min_length=1)
    last_name: str = Field(min_length=1)
    email: str = Field(min_length=1)
    address: str = ""
    phone: str = ""


class EmployeeUpdate(PersonUpdate):
    hire_date: str


class ClientUpdate(PersonUpdate):
    ruc: str = Field(min_length=1)


class InvoiceDetailCreate(BaseModel):
    serviceid: Optional[int] = Field(default=None, gt=0)
    productid: Optional[int] = Field(default=None, gt=0)
    quantity: int = Field(gt=0)


class InvoiceCreate(BaseModel):
    code: str = Field(min_length=1)
    payment_method: str = Field(min_length=1)
    status: str = Field(min_length=1)
    clientid: Optional[int] = Field(default=None, gt=0)
    appoid: Optional[int] = Field(default=None, gt=0)
    user_id: int = Field(gt=0)
    details: list[InvoiceDetailCreate] = Field(min_length=1)


class PublicAppointmentCreate(BaseModel):
    date: str = Field(min_length=10, max_length=10)
    start_time: str = Field(min_length=5, max_length=5)
    end_time: str = Field(min_length=5, max_length=5)
    description: str = Field(default="", max_length=500)
    dni: str = Field(min_length=5, max_length=20)
    name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    email: str = Field(min_length=5, max_length=160)
    phone: str = Field(min_length=7, max_length=30)
    birth_date: Optional[str] = Field(default=None, max_length=10)
    privacy_consent: bool
    marketing_consent: bool = False
    serviceid: Optional[int] = Field(default=None, gt=0)
    empid: Optional[int] = Field(default=None, gt=0)
    reward_eligible: bool = True
    reward_promotionid: Optional[int] = Field(default=None, gt=0)


class ClientAccountCreate(BaseModel):
    dni: str = Field(min_length=5, max_length=20)
    name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    email: str = Field(min_length=5, max_length=160)
    phone: str = Field(min_length=7, max_length=30)
    password: str = Field(min_length=8, max_length=128)
    privacy_consent: bool


class ClientLogin(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=1, max_length=128)


class PublicClientCreate(BaseModel):
    dni: str = Field(min_length=5, max_length=20)
    name: str = Field(min_length=1, max_length=80)
    last_name: str = Field(min_length=1, max_length=80)
    email: str = Field(min_length=5, max_length=160)
    phone: str = Field(min_length=7, max_length=30)
    birth_date: Optional[str] = Field(default=None, max_length=10)
    privacy_consent: bool
    marketing_consent: bool = False

app = FastAPI(title="Barber API", version="0.1.0")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.add_middleware(
    CORSMiddleware,
    # allow_origins=["http://localhost:3000"],
    allow_origins=["http://*:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_public_request_log: dict[str, list[float]] = defaultdict(list)
PUBLIC_RATE_LIMIT = 30
PUBLIC_RATE_WINDOW_SECONDS = 60
_client_sessions: dict[str, int] = {}
_admin_sessions: dict[str, int] = {}


def require_admin(request: Request) -> None:
    token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    userid = _admin_sessions.get(token)
    if not userid:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión administrativa inválida o expirada")
    user = get_app_user(userid)
    if user is None or user["role"] != "adm":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Se requiere un usuario administrador")


def get_authenticated_app_user(request: Request) -> dict:
    token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    userid = _admin_sessions.get(token)
    if not userid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión inválida o expirada",
        )
    user = get_app_user(userid)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario de sesión no encontrado",
        )
    return user


def require_client_session(request: Request, clientid: int) -> None:
    token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    if not token or _client_sessions.get(token) != clientid:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión inválida o expirada")


@app.middleware("http")
async def public_rate_limit(request: Request, call_next):
    if request.url.path.startswith("/api/public/"):
        client_ip = request.client.host if request.client else "unknown"
        now = monotonic()
        recent_requests = [
            timestamp
            for timestamp in _public_request_log[client_ip]
            if now - timestamp < PUBLIC_RATE_WINDOW_SECONDS
        ]
        if len(recent_requests) >= PUBLIC_RATE_LIMIT:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Demasiadas solicitudes. Intenta nuevamente en un minuto.",
            )
        recent_requests.append(now)
        _public_request_log[client_ip] = recent_requests
    return await call_next(request)


@app.on_event("startup")
def startup() -> None:
    initialize_rewards()


# @app.get("/api/health")
# def health_check() -> dict[str, str]:
#     return {"status": "ok", "service": "barber-api"}
# Servicios
@app.get("/api/services", response_model=list[Service])
def list_services():
    return list_active_services()


@app.get("/api/services/{serviceid}")
def get_service(serviceid: int):
    service = find_service(serviceid)
    if service is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Servicio no encontrado")
    return service

# Servicio
# @app.post("/api/services", status_code=status.HTTP_201_CREATED)
# def create_service(service: ServiceCreate) -> dict[str, str]:
#     insert_service(service.name, service.duration, service.price, service.status, service.img_url)
#     return {"status": "ok", "message": "Service created successfully"}

@app.post("/api/services", status_code=status.HTTP_201_CREATED)
def create_service(
    name: str = Form(...),
    duration: int = Form(...),
    price: float = Form(...),
    description: str = Form(""),
    status: bool = Form(...),
    created_by: int = Form(...),
    image: Optional[UploadFile] = File(None)) -> dict[str, str]:
    img_url = upload_image(image) if image else None
    try:
        insert_service(name, duration, price, status, created_by, img_url, description)
    except Exception as e:
        if img_url:
            delete_image(img_url)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    return {"status": "ok","message": "Service created successfully"}

@app.put("/api/services/{serviceid}")
def edit_service(
    serviceid: int,
    name: str = Form(...),
    duration: int = Form(...),
    price: float = Form(...),
    description: str = Form(""),
    update_by: int = Form(...),
    image: Optional[UploadFile] = File(None),
):
    current_service = find_service(serviceid)
    if current_service is None or not current_service["status"]:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Servicio no encontrado o inactivo")
    new_img_url = upload_image(image) if image else current_service.get("img_url")
    try:
        updated = update_service(
            serviceid,
            name,
            duration,
            price,
            description,
            update_by,
            new_img_url,
        )
    except Exception as error:
        if image and new_img_url:
            delete_image(new_img_url)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(error)) from error
    if not updated:
        if image and new_img_url:
            delete_image(new_img_url)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Servicio no encontrado o inactivo")
    if image and current_service.get("img_url") and current_service["img_url"] != new_img_url:
        delete_image(current_service["img_url"])
    return {"status": "ok", "message": "Servicio actualizado correctamente"}


@app.patch("/api/services/{serviceid}/status")
def disable_service(serviceid: int, audit: dict):
    update_by = audit.get("update_by")
    if not isinstance(update_by, int) or update_by <= 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="update_by es obligatorio")
    service = find_service(serviceid)
    if service is None or not deactivate_service(serviceid, update_by):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Servicio no encontrado")
    if service.get("img_url"):
        delete_image(service["img_url"])
    return {"status": "ok", "message": "Servicio inactivado correctamente"}

@app.delete("/api/services/{serviceid}")
def delete_service(serviceid: int, audit: dict):
    return disable_service(serviceid, audit)

# Producto
# @app.post("/api/products", status_code=status.HTTP_201_CREATED)
# def create_product(product: ProductCreate) -> dict[str, str]:
#     insert_product(product.name, product.code, product.stock, product.price, product.created_at, product.status, product.description)
#     return {"status": "ok", "message": "Product created successfully"}
@app.post("/api/products", status_code=status.HTTP_201_CREATED)
def create_product(
    name: str = Form(...),
    code: str = Form(...),
    stock: int = Form(...),
    price: float = Form(...),
    status: str = Form(...),
    description: str = Form(...),
    created_by: int = Form(...),
    image: Optional[UploadFile] = File(None)) -> dict[str, str]:
    img_url = upload_image(image) if image else None
    try:
        insert_product(name, code, stock, price, status, description, created_by, img_url)
    except Exception as e:
        if img_url:
            delete_image(img_url)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    return {"status": "ok","message": "Product created successfully"}

@app.get("/api/products")
def get_products():
    return list_products()

@app.get("/api/products/{productid}")
def get_product(productid: int):
    product = find_product(productid)
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado")
    return product


@app.put("/api/products/{productid}")
def edit_product(productid: int, product: ProductUpdate):
    if not update_product(
        productid, product.name, product.code, product.price,
        product.description, product.update_by,
    ):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado o inactivo")
    return {"status": "ok", "message": "Producto actualizado correctamente"}


@app.post("/api/products/{productid}/stock")
def add_product_stock(productid: int, entry: ProductStockEntry):
    if not add_product_stock_entry(productid, entry.quantity, entry.update_by):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Producto no encontrado o inactivo",
        )
    return {"status": "ok", "message": "Ingreso de inventario registrado correctamente"}


@app.patch("/api/products/{productid}/status")
def disable_product(productid: int, audit: dict):
    update_by = audit.get("update_by")
    if not isinstance(update_by, int) or update_by <= 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="update_by es obligatorio")
    if not deactivate_product(productid, update_by):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado")
    return {"status": "ok", "message": "Producto inactivado correctamente"}

# Empleado
@app.post("/api/employee", status_code=status.HTTP_201_CREATED)
def create_employee(employee: dict) -> dict[str, str]:
    insert_emloyee(employee["dni"], employee["name"], employee["last_name"], employee["email"], employee["address"], employee["phone"], employee["hire_date"], employee["visible"])
    return {"status": "ok", "message": "Employee created successfully"}

@app.get("/api/employees", status_code=status.HTTP_200_OK)
def list_employees() -> list[dict]:
    return list_active_employees()

# Cliente 
@app.post("/api/client", status_code=status.HTTP_201_CREATED)
def create_client(client: dict) -> dict[str, object]:
    clientid = insert_client(client["dni"], client["name"], client["last_name"], client["email"], client["address"], client["phone"], client["ruc"])
    return {"status": "ok", "message": "Client created successfully", "clientid": clientid}


@app.get("/api/clients")
def list_clients():
    return list_active_clients()


@app.get("/api/public/client/{dni}")
def get_public_client_by_dni(dni: str):
    client = find_client_by_dni(dni)
    if client is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cliente no registrado")
    return client


@app.post("/api/public/client", status_code=status.HTTP_201_CREATED)
def create_public_client(client: PublicClientCreate):
    if not client.privacy_consent:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Debes aceptar el aviso de privacidad")
    existing = find_client_by_dni(client.dni)
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un cliente registrado con esa cédula",
        )
    clientid = insert_client(
        client.dni,
        client.name,
        client.last_name,
        client.email,
        "",
        client.phone,
        client.dni,
    )
    return {"status": "ok", "clientid": clientid}


@app.post("/api/public/account", status_code=status.HTTP_201_CREATED)
def create_public_account(account: ClientAccountCreate):
    if not account.privacy_consent:
        raise HTTPException(status_code=400, detail="Debes aceptar el aviso de privacidad")
    existing = find_client_by_dni(account.dni)
    if existing is None:
        clientid = insert_client(
            account.dni, account.name, account.last_name, account.email, "",
            account.phone, account.dni,
        )
    else:
        clientid = existing["clientid"]
    try:
        create_client_account(
            clientid,
            account.email,
            hash_password(account.password),
        )
    except Exception as error:
        raise HTTPException(status_code=409, detail="Ya existe una cuenta con ese correo") from error
    session_token = token_urlsafe(32)
    _client_sessions[session_token] = clientid
    return {
        "status": "ok",
        "session_token": session_token,
        "clientid": clientid,
        "dni": account.dni,
        "name": account.name,
        "last_name": account.last_name,
        "email": account.email,
        "phone": account.phone,
    }


@app.post("/api/public/account/login")
def login_public_account(credentials: ClientLogin):
    account = login_client_account(credentials.email)
    if account is None:
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    try:
        PasswordHasher().verify(account["password_hash"], credentials.password)
    except VerifyMismatchError as error:
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos") from error
    session_token = token_urlsafe(32)
    _client_sessions[session_token] = account["clientid"]
    return {
        "session_token": session_token,
        "clientid": account["clientid"],
        "dni": account["dni"],
        "name": account["name"],
        "last_name": account["last_name"],
        "email": account["email"],
        "phone": account.get("phone", ""),
    }


@app.get("/api/client/{clientid}/rewards")
def get_rewards(clientid: int, request: Request):
    require_client_session(request, clientid)
    reward = get_client_rewards(clientid)
    reward["promotions"] = list_reward_promotions()
    return reward


@app.get("/api/reward-promotions")
def get_reward_promotions(request: Request, include_inactive: bool = False):
    require_admin(request)
    return list_reward_promotions(include_inactive=include_inactive)


@app.post("/api/reward-promotions", status_code=status.HTTP_201_CREATED)
def add_reward_promotion(promotion: RewardPromotionCreate, request: Request):
    require_admin(request)
    return create_reward_promotion(**promotion.model_dump())


@app.put("/api/reward-promotions/{promotionid}")
def edit_reward_promotion(promotionid: int, promotion: RewardPromotionUpdate, request: Request):
    require_admin(request)
    if not update_reward_promotion(promotionid, **promotion.model_dump()):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Promoción no encontrada")
    return {"status": "ok", "message": "Promoción actualizada correctamente"}


@app.patch("/api/reward-promotions/{promotionid}/status")
def change_reward_promotion_status(promotionid: int, promotion_status: RewardPromotionStatus, request: Request):
    require_admin(request)
    if not set_reward_promotion_status(promotionid, promotion_status.active):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Promoción no encontrada")
    return {"status": "ok", "message": "Estado de la promoción actualizado"}


@app.get("/api/public/account/{clientid}/appointments")
def get_client_appointments(clientid: int, request: Request):
    authorization = request.headers.get("authorization", "")
    token = authorization.removeprefix("Bearer ").strip()
    if not token or _client_sessions.get(token) != clientid:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión inválida o expirada")
    return list_client_appointments(clientid)


@app.post("/api/client/{clientid}/rewards/redeem")
def redeem_reward(clientid: int, redemption: RewardRedeemRequest, request: Request):
    require_client_session(request, clientid)
    try:
        return redeem_client_reward(clientid, redemption.promotionid)
    except ValueError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(error)) from error


@app.post("/api/admin/client/{clientid}/rewards/redeem")
def admin_redeem_reward(clientid: int, redemption: RewardRedeemRequest, request: Request):
    require_admin(request)
    try:
        return redeem_client_reward(clientid, redemption.promotionid)
    except ValueError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(error)) from error


@app.get("/api/person/{personid}")
def get_person(personid: int):
    person = find_person(personid)
    if person is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PERSON_NOT_FOUND)
    return person


@app.put("/api/person/{personid}")
def edit_person(personid: int, person: PersonUpdate):
    if not update_person(personid, **person.model_dump()):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PERSON_NOT_FOUND)
    return {"status": "ok", "message": "Persona actualizada correctamente"}


@app.patch("/api/person/{personid}/status")
def disable_person(personid: int):
    if not deactivate_person(personid):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PERSON_NOT_FOUND)
    return {"status": "ok", "message": "Persona inactivada correctamente"}


@app.get("/api/employee/{empid}")
def get_employee(empid: int):
    employee = find_employee(empid)
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EMPLOYEE_NOT_FOUND)
    return employee


@app.put("/api/employee/{empid}")
def edit_employee(empid: int, employee: EmployeeUpdate):
    if not update_employee(empid, **employee.model_dump()):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EMPLOYEE_NOT_FOUND)
    return {"status": "ok", "message": "Empleado actualizado correctamente"}


@app.patch("/api/employee/{empid}/status")
def disable_employee(empid: int):
    if not deactivate_employee(empid):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EMPLOYEE_NOT_FOUND)
    return {"status": "ok", "message": "Empleado inactivado correctamente"}


# @app.get("/api/employees")
# def get_employees():
#     return list_active_employees()


@app.get("/api/client/{clientid}")
def get_client(clientid: int):
    client = find_client(clientid)
    if client is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=CLIENT_NOT_FOUND)
    return client


@app.put("/api/client/{clientid}")
def edit_client(clientid: int, client: ClientUpdate):
    if not update_client(clientid, **client.model_dump()):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=CLIENT_NOT_FOUND)
    return {"status": "ok", "message": "Cliente actualizado correctamente"}


@app.patch("/api/client/{clientid}/status")
def disable_client(clientid: int):
    if not deactivate_client(clientid):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=CLIENT_NOT_FOUND)
    return {"status": "ok", "message": "Cliente inactivado correctamente"}


@app.delete("/api/client/{clientid}")
def delete_client(clientid: int):
    return disable_client(clientid)

# Facturacion: cabecera y detalles en una sola transaccion
@app.post("/api/invoices", status_code=status.HTTP_201_CREATED)
def create_invoice(invoice: InvoiceCreate, request: Request):
    user = get_authenticated_app_user(request)
    try:
        authorized_invoice = invoice.model_copy(
            update={"user_id": user["userid"]},
        )
        return create_invoice_service(authorized_invoice)
    except ValueError as error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(error)) from error


@app.get("/api/invoices")
def get_invoices(request: Request, issued_on: Optional[date] = None):
    user = get_authenticated_app_user(request)
    return list_invoices(
        user["userid"],
        include_all=user["role"] == "adm",
        issued_on=issued_on or datetime.now(BUSINESS_TIMEZONE).date(),
    )


@app.get("/api/invoices/{inv_heaid}")
def get_invoice(inv_heaid: int, request: Request):
    user = get_authenticated_app_user(request)
    invoice = find_invoice(
        inv_heaid,
        user_id=user["userid"],
        include_all=user["role"] == "adm",
    )
    if invoice is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Factura no encontrada")
    return invoice


@app.patch("/api/invoices/{inv_heaid}/status")
def change_invoice_status(inv_heaid: int, invoice: dict, request: Request):
    user = get_authenticated_app_user(request)
    owned_invoice = find_invoice(
        inv_heaid,
        user_id=user["userid"],
        include_all=user["role"] == "adm",
    )
    if owned_invoice is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Factura no encontrada")
    if not user["empid"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="El usuario no tiene un empleado asociado")

    invoice_status = invoice.get("status")
    if invoice_status not in {"D", "P", "C", "pendiente", "pagada", "cancelada"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Estado de factura inválido")
    if invoice_status in {"P", "pagada"}:
        status_code = "P"
    elif invoice_status in {"D", "pendiente"}:
        status_code = "D"
    else:
        status_code = "C"
    if status_code == "P":
        try:
            mark_invoice_as_paid(inv_heaid, user["empid"])
        except LookupError as error:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(error)) from error
        except ValueError as error:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(error)) from error
        return {"status": "ok", "message": "Factura marcada como pagada correctamente"}
    if not update_invoice_status(inv_heaid, status_code, user["empid"]):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Factura no encontrada")
    return {"status": "ok", "message": "Estado de factura actualizado correctamente"}


@app.get("/api/dashboard/report")
def get_dashboard_report(
    request: Request,
    period: str = "month",
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
):
    user = get_authenticated_app_user(request)
    today = datetime.now(BUSINESS_TIMEZONE).date()

    if period == "today":
        report_start = report_end = today
    elif period == "week":
        report_start = today - timedelta(days=today.weekday())
        report_end = today
    elif period == "month":
        report_start = today.replace(day=1)
        report_end = today
    elif period == "year":
        report_start = today.replace(month=1, day=1)
        report_end = today
    elif period == "custom":
        if start_date is None or end_date is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Debes indicar las fechas inicial y final del período personalizado",
            )
        report_start, report_end = start_date, end_date
    else:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Período inválido",
        )

    if report_start > report_end:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="La fecha inicial no puede ser posterior a la fecha final",
        )

    granularity = (
        "month"
        if period == "year"
        or (report_end - report_start).days > 62
        else "day"
    )
    report = get_dashboard_invoice_report(
        user["userid"],
        user["empid"],
        include_all=user["role"] == "adm",
        start_date=report_start,
        end_date=report_end,
        granularity=granularity,
    )

    return {
        "period": period,
        "start_date": report_start,
        "end_date": report_end,
        "granularity": granularity,
        **report,
    }

# Citas
@app.get("/api/dashboard/summary")
def get_dashboard_summary(request: Request):
    user = get_authenticated_app_user(request)
    return get_dashboard_invoice_summary(
        user["userid"],
        user["empid"],
        include_all=user["role"] == "adm",
        report_date=datetime.now(BUSINESS_TIMEZONE).date(),
    )


@app.get("/api/appointments")
def get_appointments(request: Request):
    user = get_authenticated_app_user(request)
    return list_active_appointments(
        user["empid"],
        include_all=user["role"] == "adm",
    )


@app.get("/api/public/appointments")
def get_public_appointments():
    return list_public_appointments()


@app.get("/api/public/employees")
def get_public_employees():
    return list_public_employees()


@app.post("/api/public/appointment", status_code=status.HTTP_201_CREATED)
def create_public_booking(appointment: PublicAppointmentCreate, request: Request):
    if not appointment.privacy_consent:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Debes aceptar el aviso de privacidad")
    if appointment.start_time >= appointment.end_time:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="La hora de fin debe ser posterior al inicio")
    reward_clientid = None
    if appointment.reward_promotionid is not None:
        token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
        reward_clientid = _client_sessions.get(token)
        if not reward_clientid:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión inválida o expirada")
    try:
        appointment_data = appointment.model_dump(
            exclude={"privacy_consent", "marketing_consent"}
        )
        create_public_appointment(**appointment_data, reward_clientid=reward_clientid)
    except ClientDailyAppointmentError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya tienes una cita registrada para ese día. Si deseas modificarla, solicita el cambio al personal de la barbería.",
        ) from error
    except AppointmentConflictError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ese horario ya está ocupado") from error
    except ValueError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(error)) from error
    return {"status": "ok", "message": "Solicitud de cita enviada correctamente"}


@app.post("/api/appointment", status_code=status.HTTP_201_CREATED)
def create_appointment(appointment: dict) -> dict[str, str]:
    try:
        insert_appointment(appointment["date"], appointment["start_time"], appointment["end_time"], appointment["description"], appointment["status"], appointment["empid"], appointment["clientid"])
    except ClientDailyAppointmentError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El cliente ya tiene una cita registrada para ese día.") from error
    except AppointmentConflictError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ese horario ya está ocupado") from error
    return {"status": "ok", "message": "Appointment created successfully"}


@app.put("/api/appointment/{appoid}")
def edit_appointment(appoid: int, appointment: dict):
    user_id = appointment.get("user_id")
    if not isinstance(user_id, int) or user_id <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Se requiere un usuario válido")
    app_user = get_app_user(user_id)
    if app_user is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Usuario inválido")
    try:
        updated = update_appointment(appoid, appointment["date"], appointment["start_time"], appointment["end_time"], appointment["description"], appointment["status"], appointment["empid"], appointment["clientid"], app_user["empid"])
    except ClientDailyAppointmentError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="El cliente ya tiene otra cita registrada para ese día.") from error
    except AppointmentConflictError as error:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ese horario ya está ocupado") from error
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cita no encontrada")
    return {"status": "ok", "message": "Cita actualizada correctamente"}


@app.patch("/api/appointment/{appoid}/status")
def change_appointment_status(appoid: int, appointment: dict):
    appointment_status = appointment.get("status")
    if appointment_status not in {"P", "A", "F"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Estado de cita inválido")
    user_id = appointment.get("user_id")
    if not isinstance(user_id, int) or user_id <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Se requiere un usuario válido")
    app_user = get_app_user(user_id)
    if app_user is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Usuario inválido")
    if not update_appointment_status(appoid, appointment_status, app_user["empid"]):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="La cita no existe o ya está finalizada")
    return {"status": "ok", "message": "Estado de cita actualizado correctamente"}


@app.delete("/api/appointment/{appoid}")
def delete_appointment(appoid: int, appointment: dict):
    user_id = appointment.get("user_id")
    if not isinstance(user_id, int) or user_id <= 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Se requiere un usuario válido")
    app_user = get_app_user(user_id)
    if app_user is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Usuario inválido")
    if not deactivate_appointment(appoid, app_user["empid"]):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cita no encontrada")
    return {"status": "ok", "message": "Cita cancelada correctamente"}

# usuario de la aplicacion
@app.post("/api/appuser", status_code=status.HTTP_201_CREATED)
def create_appuser(appuser: dict) -> dict[str, str]:
    hash_pass= hash_password(appuser["password"])
    insert_appuser(appuser["username"], hash_pass, appuser["role"],appuser["dni"])
    return {"status": "ok", "message": "App user created successfully"}

# login
@app.post("/api/login")
def login_result(credentials: dict) -> dict[str, object]:
    very_pass = PasswordHasher()
    user = login(credentials["username"])
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales inválidas")
    try:
        very_pass.verify(user["password"],credentials["password"])
    except VerifyMismatchError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales inválidas"
        )
    session_token = token_urlsafe(32)
    _admin_sessions[session_token] = user["userid"]   
    return {
        "status": "ok","message": "Login successful","username": user["username"],
        "last_name": user["last_name"],"role": user["role"],
        "userid": user["userid"], "empid": user["empid"],
        "session_token": session_token, "name":user["name"]
    }


@app.post("/api/logout")
def logout(request: Request):
    token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    _admin_sessions.pop(token, None)
    _client_sessions.pop(token, None)
    return {"status": "ok"}


@app.get("/api/me/profile")
def get_my_profile(request: Request):
    user = get_authenticated_app_user(request)
    employee_id = user.get("empid")
    if not employee_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El usuario no tiene un perfil de empleado asociado",
        )

    profile = find_employee(employee_id)
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=EMPLOYEE_NOT_FOUND)
    return {
        "name": profile["name"],
        "last_name": profile["last_name"],
        "dni": profile["dni"],
        "address": profile["address"] or "",
        "phone": profile["phone"] or "",
        "email": profile["email"] or "",
        "img_url": user.get("img_url"),
    }


@app.put("/api/me/profile")
def update_my_profile(
    request: Request,
    address: str = Form(..., max_length=500),
    phone: str = Form(..., max_length=30),
    email: str = Form(..., min_length=1, max_length=160),
    image: Optional[UploadFile] = File(None),
):
    user = get_authenticated_app_user(request)
    employee_id = user.get("empid")
    if not employee_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El usuario no tiene un perfil de empleado asociado",
        )

    img_url = None
    if image is not None and image.filename:
        try:
            img_url = upload_profile_image(image)
        except ValueError as error:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(error),
            ) from error

    try:
        updated_profile = update_employee_contact(
            user["userid"],
            employee_id,
            address,
            phone,
            email,
            img_url,
        )
    except Exception:
        if img_url:
            delete_image(img_url)
        raise

    if updated_profile is None:
        if img_url:
            delete_image(img_url)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=EMPLOYEE_NOT_FOUND,
        )

    previous_img_url = user.get("img_url")
    if (
        img_url
        and previous_img_url
        and Path(previous_img_url).parent == Path("uploads/profiles")
    ):
        delete_image(previous_img_url)

    return {
        "name": updated_profile["name"],
        "last_name": updated_profile["last_name"],
        "dni": updated_profile["dni"],
        "address": updated_profile["address"] or "",
        "phone": updated_profile["phone"] or "",
        "email": updated_profile["email"] or "",
        "img_url": updated_profile["img_url"],
    }


@app.post("/api/admin/change-password", status_code=status.HTTP_201_CREATED)
def change_admin_password(password_change: AdminPasswordChange, request: Request):
    token = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    userid = _admin_sessions.get(token)
    password_hash = get_app_user_password(userid)
    try:
        if password_hash is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contrasena Actual Incorrecta")
        PasswordHasher().verify(password_hash, password_change.current_password)
    except VerifyMismatchError as error:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))  
    if not change_app_user_password(userid, hash_password(password_change.new_password)):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="La contraseña actual es incorrecta")
    return {"status": "ok", "message": "Contraseña actualizada correctamente"}
      
    # password_hash = get_app_user_password(userid)
    # if password_hash is None:
    #     raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado")

    # try:
    #     PasswordHasher().verify(password_hash, password_change.current_password)
    # except VerifyMismatchError as error:
    #     raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="La contraseña actual es incorrecta") from error

    # if not change_app_user_password(userid, hash_password(password_change.new_password)):
    #     raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado")
    # return {"status": "ok", "message": "Contraseña actualizada correctamente"}


# send email 
@app.post("/api/invoices/{invoice_id}/send-email")
def send_invoice(
    invoice_id: int,
    request: Request,
    background_tasks: BackgroundTasks,
):
    user = get_authenticated_app_user(request)
    invoice = find_invoice(
        invoice_id,
        user_id=user["userid"],
        include_all=user["role"] == "adm",
    )
    if invoice is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Factura no encontrada",
        )
    background_tasks.add_task(process_mail, invoice)
    return {"status": "ok", "message": "Email sending in progress"}

def process_mail(invoice):
    pdf= generate_invoice_pdf(invoice)  # Generate PDF from invoice details
    try:
        send_email(recipient=invoice["client_email"],pdf_path=pdf,invoice_number=invoice["code"])
    except Exception as e:
        print(f"Error sending email: {e}")
    finally:
        Path(pdf).unlink(missing_ok=True)


def generate_invoice_pdf(invoice: dict) -> str:
    template = env.get_template("invoice.html")
    logo=(ASSETS_DIR / "alvaberber_icon.png").as_uri()
    print(invoice)
    html_content = template.render(invoice=invoice, logo=logo)
    filename = f"/tmp/comprobante_{invoice['code']}.pdf"
    HTML(string=html_content).write_pdf(filename)

    return filename
