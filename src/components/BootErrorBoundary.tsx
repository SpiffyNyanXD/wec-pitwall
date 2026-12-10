import React from "react";
import ErrorFallback from "@/components/ErrorFallback";
import { reportErrorToSentry } from "@/lib/deferredSentry";

interface BootErrorBoundaryProps {
  children: React.ReactNode;
}

interface BootErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class BootErrorBoundary extends React.Component<
  BootErrorBoundaryProps,
  BootErrorBoundaryState
> {
  constructor(props: BootErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): BootErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    reportErrorToSentry(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}

export default BootErrorBoundary;
