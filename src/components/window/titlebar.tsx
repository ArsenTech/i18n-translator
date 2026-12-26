import { lazy, Suspense } from "react";
import { MenubarLoader } from "../../loaders/titlebar";
import { Skeleton } from "../ui/skeleton";
import { cn } from "@/lib/utils";
import { useSettings } from "@/context/settings";

const LogoDropdown = lazy(()=>import("./logo-dropdown"));
const MenuBar = lazy(()=>import("./menubar"))
const WindowControl = lazy(()=>import("./controls"))

interface TitleBarProps{
     title?: string
}
export default function TitleBar({title}: TitleBarProps){
     const {settings} = useSettings()
     return (
          <div className={cn(
               "flex items-center justify-between gap-2 text-secondary-foreground pl-2 sticky top-0 left-0 z-30 w-full h-9 backdrop-blur-md",
               settings.titlebarStyle==="solid" && "bg-secondary/90 border-b shadow-xs",
               settings.titlebarStyle==="gradient" && "bg-linear-to-r from-secondary/90 to-background"
          )}>
               <Suspense fallback={<MenubarLoader/>}>
                    <div className="flex items-center gap-2">
                         <LogoDropdown title={title}/>
                         <MenuBar/>
                    </div>
               </Suspense>
               <div
                    data-tauri-drag-region
                    className="flex-1 h-full"
               />
               <Suspense fallback={<Skeleton className="h-9 w-27"/>}>
                    <WindowControl/>
               </Suspense>
          </div>
     )
}