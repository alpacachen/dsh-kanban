import { t } from "./i18n"

type PathRemote = { open(request: { path: string }, signal: AbortSignal): Promise<{ ok: boolean }> }

/** Only OS opening uses the native opener; previews never navigate away from Workflow. */
export function createWorkflowFileActions(remote: PathRemote) {
  return { async openDirectory(path: string, signal: AbortSignal) {
    signal.throwIfAborted()
    const result = await remote.open({ path }, signal)
    if (!result.ok) throw Error(t("wfFilesOpenFailed"))
  } }
}
