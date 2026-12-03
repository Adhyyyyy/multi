import { CaregiverSidebar } from "@/components/dashboard/CaregiverSidebar";

export default function CaregiverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex bg-[#FAF6F0]">
      {/* Slender Curatorial Sidebar */}
      <CaregiverSidebar />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
