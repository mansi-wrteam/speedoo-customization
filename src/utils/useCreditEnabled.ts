import { useAppSelector } from "@/redux/hooks";

/** Admin switch for new credit purchases in the active module; on until the settings say otherwise. */
export const useCreditEnabled = (): boolean =>
  useAppSelector((state) => state.Setting.setting?.credit_enabled) !== false;
