export default function Topbar() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-800 px-6">
      <h2 className="text-xl font-semibold">
        Dashboard
      </h2>

      <div className="rounded-full bg-blue-600 px-4 py-2">
        User
      </div>
    </header>
  );
}