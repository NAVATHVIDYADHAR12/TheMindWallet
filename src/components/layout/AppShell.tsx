import { ReactNode } from "react";
import { Brain, ShieldCheck, LogOut, LogIn } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

interface AppShellProps {
  children: ReactNode;
}


export const AppShell = ({ children }: AppShellProps) => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className={cn("mw-pointer-parallax mw-logo-orb flex h-9 w-9 items-center justify-center rounded-2xl")}
            >
              <Brain className="h-5 w-5 text-foreground" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-[0.18em] text-foreground uppercase">MindWallet</p>
              <p className="text-xs text-foreground/80">Agentic Attention Management</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full bg-primary px-3 py-1 text-[0.7rem] font-medium tracking-[0.14em] text-primary-foreground shadow-sm shadow-primary/40 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Automation protecting exam focus</span>
            </span>
            {!loading && (
              user ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-full px-3 text-[0.75rem]"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-1.5 h-3.5 w-3.5" />
                  Log out
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-full px-3 text-[0.75rem]"
                  onClick={() => navigate("/auth")}
                >
                  <LogIn className="mr-1.5 h-3.5 w-3.5" />
                  Log in
                </Button>
              )
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-10 pt-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
};

export default AppShell;
