import { MenubarContent, MenubarItem, MenubarMenu, MenubarShortcut, MenubarSub, MenubarSubContent, MenubarSubTrigger, MenubarTrigger } from "@/components/ui/menubar";
import { useTreeSidebar } from "@/context/tree-sidebar";
import ViewActions from "@/actions/view";
import { useGlossary } from "@/context/glossary";
import { useEditor } from "@/context/editor";
import { useTranslation } from "react-i18next";
import { useCtrlView } from "@/hooks/use-kbd-shortcuts";

export default function ViewMenu(){
     const {t} = useTranslation("menubar",{
          keyPrefix: "view"
     })
     const {setOpen: setOpenTree} = useTreeSidebar()
     const {setOpen: setOpenGlossary} = useGlossary()
     const {setMissingOnly} = useEditor()
     const ctrlKey = useCtrlView()
     return (
          <MenubarMenu>
               <MenubarTrigger className="tracking-tight">{t("title")}</MenubarTrigger>
               <MenubarContent>
                    <MenubarSub>
                         <MenubarSubTrigger>{t("sidebar.title")}</MenubarSubTrigger>
                         <MenubarSubContent>
                              <MenubarItem onClick={()=>setOpenTree(prev=>!prev)}>{t("sidebar.translation")}</MenubarItem>
                              <MenubarItem onClick={()=>setOpenGlossary(prev=>!prev)}>{t("sidebar.glossary")}</MenubarItem>
                         </MenubarSubContent>
                    </MenubarSub>
                    <MenubarItem onClick={()=>setMissingOnly(prev => !prev)}>{t("toggle-missing")}</MenubarItem>
                    <MenubarSub>
                         <MenubarSubTrigger>{t("zoom.title")}</MenubarSubTrigger>
                         <MenubarSubContent>
                              <MenubarItem onClick={ViewActions.zoomIn}>
                                   {t("zoom.in")}
                                   <MenubarShortcut>{ctrlKey}+Plus</MenubarShortcut>
                              </MenubarItem>
                              <MenubarItem onClick={ViewActions.zoomOut}>
                                   {t("zoom.out")}
                                   <MenubarShortcut>{ctrlKey}+Minus</MenubarShortcut>
                              </MenubarItem>
                              <MenubarItem onClick={ViewActions.resetZoom}>
                                   {t("zoom.reset")}
                                   <MenubarShortcut>{ctrlKey}+0</MenubarShortcut>
                              </MenubarItem>
                         </MenubarSubContent>
                    </MenubarSub>
               </MenubarContent>
          </MenubarMenu>
     )
}