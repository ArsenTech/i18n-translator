import EditActions from "@/actions/edit"
import FileActions from "@/actions/file"
import ViewActions from "@/actions/view"
import { toast } from "sonner"
import { ShortcutsType } from "../types/shortcuts"

export const KBD_SHORTCUTS: ShortcutsType = {
     "meta++": _ => ViewActions.zoomIn(),
     "meta+-": _ => ViewActions.zoomOut(),
     "meta+0": _ => ViewActions.resetZoom(),
     "meta+s": ({table, targetPath, setIsDirty, langs, settings, t}) => FileActions.saveAll({
          table, targetPath, langs,
          preserveTranslations: settings.preserveEmpty,
          preserveMetadata: settings.xliffPreserveMeta
     }, t).then(res=>{
          if(res?.error) toast.error("Failed to save the file",{
               description: res.error
          })
          if(res?.success) {
               toast.success(res.success)
               setIsDirty(false)
          }
     }),
     "meta+shift+s": ({table, setIsDirty, langs, settings, t, filters}) => FileActions.saveAs({
          table, langs, filters,
          preserveTranslations: settings.preserveEmpty,
          preserveMetadata: settings.xliffPreserveMeta
     }, t).then(res=>{
          if(res?.error) toast.error("Failed to save the file",{
               description: res.error
          })
          if(res?.success) {
               toast.success(res.success)
               setIsDirty(false)
          }
     }),
     "meta+a": ({setSelectedKeys, table}) => EditActions.selectAll(table,setSelectedKeys),
     "esc": ({setSelectedKeys}) => EditActions.clearSelection(setSelectedKeys),
     "meta+enter": ({setOpenCommand}) => setOpenCommand(true)
}