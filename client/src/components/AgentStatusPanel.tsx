
import {
  CheckCircle2,
  LoaderCircle,
  CircleAlert,
} from "lucide-react";

import type { AgentStatus } from "../types/chat";

interface Props {
  status?: AgentStatus;
}

export default function AgentStatusPanel({
  status,
}: Props) {
  if (!status) return null;

  const completed = status.stage === "completed";
  const failed = status.stage === "failed";

  return (
    <div className="agent-status-panel">
      {completed ? (
        <CheckCircle2
          size={16}
          className="agent-status-success"
        />
      ) : failed ? (
        <CircleAlert
          size={16}
          className="agent-status-error"
        />
      ) : (
        <LoaderCircle
          size={16}
          className="chart-spinner"
        />
      )}

      <span>{status.message}</span>
    </div>
  );
}
