import { Link, NavLink, Outlet } from "react-router";
import { Role } from "core/constants/role.ts";
import { useSession } from "../lib/auth-client";
import { useTheme } from "../lib/use-theme";
import UserMenu from "./UserMenu";
import {
  LayoutDashboard,
  Ticket,
  Users,
  Sun,
  Moon,
} from "lucide-react";

export default function Layout() {
  const { data: session } = useSession();
  const { theme, toggleTheme } = useTheme();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 text-[13px] font-medium px-3 py-1.5 rounded-lg transition-all duration-200 ${
      isActive
        ? "text-primary-foreground bg-primary"
        : "text-muted-foreground hover:text-foreground hover:bg-accent"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <nav className="sticky top-0 z-50 bg-background border-b px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Link
            to="/"
            className="flex items-center gap-2 mr-5 group"
          >
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">
                H
              </span>
            </div>
            <span className="text-[15px] font-semibold tracking-tight group-hover:text-foreground transition-colors">
              Helpdesk
            </span>
          </Link>
          <NavLink to="/" end className={navLinkClass}>
            <LayoutDashboard className="h-3.5 w-3.5" />
            Dashboard
          </NavLink>
          <NavLink to="/tickets" className={navLinkClass}>
            <Ticket className="h-3.5 w-3.5" />
            Tickets
          </NavLink>
          {session?.user?.role === Role.admin && (
            <NavLink to="/users" className={navLinkClass}>
              <Users className="h-3.5 w-3.5" />
              Users
            </NavLink>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="inline-flex items-center justify-center rounded-lg h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200 cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <div className="h-5 w-px bg-border mx-2" />
          <UserMenu />
        </div>
      </nav>
      <main className="flex-1 px-8 py-8 max-w-[1200px] w-full mx-auto animate-in fade-in slide-in-from-bottom-2 duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]">
        <Outlet />
      </main>
    </div>
  );
}
