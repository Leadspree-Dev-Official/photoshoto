import Link from "next/link";
import { Camera } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-paper lg:flex">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=80)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/70" />
        <Link href="/" className="relative z-10 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-paper text-ink">
            <Camera className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-2xl tracking-tight">PhotoShoto</span>
        </Link>
        <div className="relative z-10 max-w-md space-y-6">
          <p className="eyebrow text-paper/70">For photographers</p>
          <h2 className="font-display text-4xl leading-tight">
            One studio for your work, your clients and your money.
          </h2>
          <p className="text-sm leading-relaxed text-paper/70">
            The marketplace brings couples to you. The studio keeps inquiries,
            contracts, milestone billing and galleries in one calm place.
          </p>
        </div>
        <p className="relative z-10 text-xs text-paper/50">
          © {new Date().getFullYear()} PhotoShoto Marketplace
        </p>
      </div>
      <div className="flex items-center justify-center bg-paper px-6 py-14">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
