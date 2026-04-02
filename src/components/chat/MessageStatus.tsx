// src/components/chat/MessageStatus.tsx
import { useTheme } from "@/contexts/ThemeContext";
import type { ReceiptStatus } from "@/types";
import { Check, CheckCheck } from "lucide-react-native";
import React, { memo } from "react";

interface MessageStatusProps {
  status: ReceiptStatus;
  size?: number;
}

function MessageStatusComponent({ status, size = 16 }: MessageStatusProps) {
  const { colors } = useTheme();

  switch (status) {
    case "sent":
      return (
        <Check size={size} color={colors.receiptUnread} strokeWidth={2.5} />
      );
    case "delivered":
      return (
        <CheckCheck
          size={size}
          color={colors.receiptUnread}
          strokeWidth={2.5}
        />
      );
    case "read":
      return (
        <CheckCheck size={size} color={colors.receiptRead} strokeWidth={2.5} />
      );
    default:
      return null;
  }
}

export default memo(MessageStatusComponent);
