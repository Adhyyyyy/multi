import Link from "next/link";
import { Heart, Home, Users, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#FAF6F0] text-[#23201D] selection:bg-[#F6E9E2] selection:text-[#C45B38]">
      {/* Minimal Header */}
      <header className="px-6 md:px-10 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#C45B38] text-[#FFFCF8] flex items-center justify-center shadow-xs">
            <Heart className="w-4 h-4 fill-current" />
          </span>
          <span className="font-serif-editorial text-xl tracking-tight text-[#23201D]">
            EchoMind
          </span>
        </div>

        <Link
          href="/auth/login"
          className="px-4 py-2 rounded-full bg-[#FFFCF8] border border-[#E6DDD0] hover:border-[#C45B38] text-xs font-medium text-[#23201D] transition-colors"
        >
          Sign In
        </Link>
      </header>

      {/* Essential Centered Home */}
      <main className="max-w-3xl w-full mx-auto px-6 py-12 flex-1 flex flex-col justify-center">
        <div className="text-center mb-12 space-y-3">
          <h1 className="font-serif-editorial text-4xl md:text-5xl text-[#23201D] leading-tight">
            Cherished moments,{" "}
            <span className="italic text-[#C45B38]">gently remembered.</span>
          </h1>
          <p className="text-base text-[#524B44]">
            A calm family memory companion for loved ones and caregivers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Link
            href="/patient"
            className="group rounded-3xl bg-[#FFFCF8] border border-[#E6DDD0] hover:border-[#C45B38] p-8 transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="space-y-4">
              <span className="w-12 h-12 rounded-2xl bg-[#F6E9E2] text-[#C45B38] flex items-center justify-center">
                <Home className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-serif-editorial text-2xl text-[#23201D] group-hover:text-[#C45B38] transition-colors">
                  Patient View
                </h2>
                <p className="text-sm text-[#524B44] mt-1">
                  Photos, family voices, and gentle prompts.
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-2 text-sm font-medium text-[#C45B38]">
              <span>Open</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            href="/caregiver"
            className="group rounded-3xl bg-[#F3ECE2]/80 hover:bg-[#FFFCF8] border border-[#E6DDD0] hover:border-[#536B5E] p-8 transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between"
          >
            <div className="space-y-4">
              <span className="w-12 h-12 rounded-2xl bg-[#EBF0EC] text-[#536B5E] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-serif-editorial text-2xl text-[#23201D] group-hover:text-[#536B5E] transition-colors">
                  Family &amp; Caregiver
                </h2>
                <p className="text-sm text-[#524B44] mt-1">
                  Albums, loved ones, and daily routines.
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-2 text-sm font-medium text-[#23201D] group-hover:text-[#536B5E] transition-colors">
              <span>Open</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </main>

      {/* Quiet Single-Line Disclaimer */}
      <footer className="py-5 px-6 text-center text-[11px] text-[#847B71]">
        EchoMind-AI • Non-clinical cognitive support tool (not for medical diagnosis)
      </footer>
    </div>
  );
}
