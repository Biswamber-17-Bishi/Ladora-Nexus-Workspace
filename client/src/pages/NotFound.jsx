import { useNavigate } from "react-router-dom";
import { Compass } from "lucide-react";

import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 text-ink">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The page you are looking for doesn't exist or has been moved."
        action={
          <Button plain onClick={() => navigate("/")}>
            Back to home
          </Button>
        }
      />
    </div>
  );
}
