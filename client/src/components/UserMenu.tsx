import { useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import ErrorMessage from "@/components/ErrorMessage";

export default function UserMenu() {
  const { data: session } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const logout = useMutation({
    mutationFn: async () => {
      // Better Auth reports failures in the result instead of throwing
      const { error } = await signOut();
      if (error) throw new Error(error.message || "Sign out failed");
    },
    onSuccess: () => {
      // Don't leave this user's data cached for whoever signs in next
      queryClient.removeQueries();
      navigate("/login", { replace: true });
    },
  });

  return (
    <div className="flex items-center gap-2">
      {logout.error && (
        <div role="alert">
          <ErrorMessage message="Failed to sign out" />
        </div>
      )}
      <span className="text-[13px] text-muted-foreground">
        {session?.user.name}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="text-[13px] text-muted-foreground"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
      >
        <LogOut className="size-3.5" />
        Sign out
      </Button>
    </div>
  );
}
