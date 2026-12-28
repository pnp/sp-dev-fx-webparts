import * as React from "react";

export const renderDetailsListContent = (
  content: React.ReactNode,
  className?: string,
): React.ReactNode => {
  if (typeof content === "string" || typeof content === "number") {
    return <span className={className}>{content}</span>;
  }
  return content;
};
