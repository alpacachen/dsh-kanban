import { Fragment } from "react"
import type { ModelRuntime } from "../src/client/WorkflowStageModel"

export const modelRuntime: ModelRuntime = {
  useMobile: () => false,
  useDocumentPortal: () => Fragment,
}
