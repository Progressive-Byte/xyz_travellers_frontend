import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/PasswordResetForms";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

// The URL carries a one-time token, so keep it out of Referer headers and search results.
export const metadata: Metadata = {
  title: "Reset password",
  referrer: "no-referrer",
  robots: { index: false },
};

type ResetPasswordRouteProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function ResetPasswordRoute({ searchParams }: ResetPasswordRouteProps) {
  const { token } = await searchParams;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <ResetPasswordForm token={typeof token === "string" ? token : ""} />
      </main>
      <Footer />
    </div>
  );
}
