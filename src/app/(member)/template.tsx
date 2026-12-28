export default function MembershipTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter print:animate-none">{children}</div>;
}
