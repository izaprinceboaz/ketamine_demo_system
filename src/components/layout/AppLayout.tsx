import { useState } from "react"
import { NavLink, Outlet } from "react-router"
import { LogOut, Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useAuth } from "@/features/auth/auth-context"
import { appRoleLabels } from "@/lib/labels"
import { cn } from "@/lib/utils"
import { navItems } from "./nav-items"

// Page frame for every signed-in screen: sidebar on desktop, slide-out menu on phones
export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen md:grid md:grid-cols-[15rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen border-r bg-muted/30 md:block">
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Phone top bar with menu button */}
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background px-4 md:hidden">
          <Sheet open={menuOpen} onOpenChange={(open) => setMenuOpen(open)}>
            <SheetTrigger render={<Button variant="ghost" size="icon" aria-label="Open menu" />}>
              <Menu />
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SidebarContent onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="font-semibold">KTRC Clinic</span>
        </header>

        {/* The current page renders here */}
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { session, role, canEdit, signOut } = useAuth()
  const items = navItems.filter((item) => !item.roles || (role && item.roles.includes(role)))

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-4 py-5">
        <p className="font-semibold">KTRC Clinic</p>
        <p className="text-xs text-muted-foreground">Ketamine Treatment &amp; Research Center</p>
      </div>

      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"} // "/" should only be active on the dashboard itself
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 border-t p-4">
        <div className="text-sm">
          <p className="truncate font-medium" title={session?.user.email}>{session?.user.email}</p>
          <p className="text-xs text-muted-foreground">
            {role && appRoleLabels[role]}
            {!canEdit && " · view only"}
          </p>
        </div>
        <Button variant="outline" size="sm" className="w-full" onClick={() => void signOut()}>
          <LogOut className="size-4" />
          Sign out
        </Button>
      </div>
    </div>
  )
}
