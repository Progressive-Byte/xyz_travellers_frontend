import { ForgotPasswordForm } from "@/components/auth/PasswordResetForms";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function ForgotPasswordRoute() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <ForgotPasswordForm />
      </main>
      <Footer />
    </div>
  );
}
