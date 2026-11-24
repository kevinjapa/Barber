import { AppointmentBookingPage } from "@/features/public/booking/AppointmentBookingPage";

export const metadata = {
  title: "Reservar cita | AlvaBarber",
  description: "Elige la fecha y horario para reservar tu cita.",
};

export default function AppointmentRoute() {
  return <AppointmentBookingPage />;
}
