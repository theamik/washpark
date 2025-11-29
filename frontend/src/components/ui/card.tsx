import * as React from "react";

export function Card({ className = "", children }: any) {
  return (
    <div className={`rounded-lg border bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function CardContent({ className = "", children }: any) {
  return <div className={`p-4 ${className}`}>{children}</div>;
}
