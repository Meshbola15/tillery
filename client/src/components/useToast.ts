import { createContext, useContext } from 'react'

export const ToastCtx = createContext<(msg: string) => void>(() => {})

/** Show the app-wide toast. Use for actions a real backend would carry out. */
export const useToast = () => useContext(ToastCtx)
