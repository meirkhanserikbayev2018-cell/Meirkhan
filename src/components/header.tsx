import Link from "next/link";
import { HardHat, LogOut, Search, Store, User, Shield } from "lucide-react";
import { logout } from "@/actions/auth";
import { getSession } from "@/lib/auth";
import { CartLink } from "./cart/cart-link";

function SearchForm({ className }: { className?: string }) {
  return (
    <form action="/catalog" className={className} role="search">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          name="q"
          placeholder="Цемент М500, арматура 12, ГКЛ…"
          className="h-10 w-full rounded-md border border-border bg-white pl-9 pr-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>
    </form>
  );
}

export async function Header() {
  const session = await getSession();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:h-16">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-lg">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-white">
            <HardHat className="h-5 w-5" />
          </span>
          <span className="hidden sm:inline">СтройМаркет</span>
        </Link>
        <Link href="/catalog" className="hidden text-sm font-medium hover:text-primary md:inline">
          Каталог
        </Link>
        <SearchForm className="hidden flex-1 sm:block" />
        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          {session?.role === "seller" && (
            <Link href="/seller" className="flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted" title="Кабинет поставщика">
              <Store className="h-5 w-5" />
              <span className="hidden lg:inline">Кабинет поставщика</span>
            </Link>
          )}
          {session?.role === "admin" && (
            <Link href="/admin" className="flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted" title="Админка">
              <Shield className="h-5 w-5" />
              <span className="hidden lg:inline">Админка</span>
            </Link>
          )}
          {session ? (
            <>
              <Link href="/account/orders" className="flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted" title="Мои заказы">
                <User className="h-5 w-5" />
                <span className="hidden lg:inline">{session.name}</span>
              </Link>
              <form action={logout}>
                <button className="flex items-center rounded-md px-2 py-2 text-sm hover:bg-muted cursor-pointer" title="Выйти">
                  <LogOut className="h-5 w-5" />
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className="flex items-center gap-1 rounded-md px-2 py-2 text-sm hover:bg-muted">
              <User className="h-5 w-5" />
              <span className="hidden sm:inline">Войти</span>
            </Link>
          )}
          <CartLink />
        </div>
      </div>
      <div className="px-4 pb-2 sm:hidden">
        <SearchForm />
      </div>
    </header>
  );
}
