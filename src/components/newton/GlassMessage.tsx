import { cn } from "@/lib/utils";
import { Sparkles, User } from "lucide-react";
import { motion } from "framer-motion";

interface GlassMessageProps {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: Date;
  isLoading?: boolean;
}

export function GlassMessage({ role, content, timestamp, isLoading }: GlassMessageProps) {
  const isUser = role === "user";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn(
        "flex gap-3",
        isUser && "flex-row-reverse"
      )}
    >
      {/* Avatar */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
        className={cn(
          "flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center",
          "shadow-lg backdrop-blur-xl",
          isUser 
            ? "bg-gradient-to-br from-primary/20 to-primary/10 border border-primary/20"
            : "bg-gradient-to-br from-newton-primary/30 to-newton-accent/30 border border-newton-primary/30"
        )}
      >
        {isUser ? (
          <User className="w-5 h-5 text-primary" />
        ) : (
          <Sparkles className="w-5 h-5 text-newton-primary" />
        )}
      </motion.div>

      {/* Message Bubble */}
      <div
        className={cn(
          "flex-1 max-w-[80%]",
          isUser && "flex justify-end"
        )}
      >
        <div
          className={cn(
            "relative p-4 rounded-3xl",
            "backdrop-blur-xl border",
            "shadow-[0_8px_32px_rgba(0,0,0,0.08)]",
            isUser 
              ? "bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 rounded-tr-lg"
              : "bg-gradient-to-br from-background/80 to-background/60 border-border/30 rounded-tl-lg"
          )}
        >
          {/* Glass shine effect */}
          <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
            <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-white/10 to-transparent rotate-12" />
          </div>

          {isLoading ? (
            <div className="flex items-center gap-2">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="w-2 h-2 rounded-full bg-newton-primary"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                className="w-2 h-2 rounded-full bg-newton-primary"
              />
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                className="w-2 h-2 rounded-full bg-newton-primary"
              />
            </div>
          ) : (
            <p className="relative text-sm leading-relaxed text-foreground whitespace-pre-wrap">
              {content}
            </p>
          )}

          {timestamp && !isLoading && (
            <p className="relative mt-2 text-[10px] text-muted-foreground">
              {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
