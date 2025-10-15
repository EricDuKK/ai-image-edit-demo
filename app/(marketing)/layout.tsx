import { FloatingNavDemo } from "@/components/floating-nav-demo";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <FloatingNavDemo />
      {children}
    </>
  );
}
