import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RealtimeChannel } from "@supabase/supabase-js";
import { Database } from "@/integrations/supabase/types";

type TableName = keyof Database["public"]["Tables"];
type PostgresChangeEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

interface ChangePayload<T> {
  eventType: PostgresChangeEvent;
  new: T;
  old: T;
}

interface UseRealtimeOptions<T> {
  table: TableName;
  schema?: string;
  event?: PostgresChangeEvent;
  filter?: string;
  onInsert?: (payload: T) => void;
  onUpdate?: (payload: { old: T; new: T }) => void;
  onDelete?: (payload: T) => void;
  onChange?: (payload: ChangePayload<T>) => void;
}

export function useRealtimeSubscription<T>({
  table,
  schema = "public",
  event = "*",
  filter,
  onInsert,
  onUpdate,
  onDelete,
  onChange,
}: UseRealtimeOptions<T>) {
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    const channelName = `${table}-changes-${Date.now()}`;
    
    const channel = supabase.channel(channelName);
    
    const subscription = channel.on(
      "postgres_changes" as never,
      {
        event,
        schema,
        table,
        ...(filter ? { filter } : {}),
      } as never,
      (payload: ChangePayload<T>) => {
        onChange?.(payload);

        if (payload.eventType === "INSERT" && onInsert) {
          onInsert(payload.new);
        } else if (payload.eventType === "UPDATE" && onUpdate) {
          onUpdate({ old: payload.old, new: payload.new });
        } else if (payload.eventType === "DELETE" && onDelete) {
          onDelete(payload.old);
        }
      }
    );

    subscription.subscribe();
    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [table, schema, event, filter, onInsert, onUpdate, onDelete, onChange]);

  return channelRef.current;
}
