import { Module } from "@medusajs/framework/utils"
import StickerModuleService from "./service"

export const STICKER_MODULE = "sticker"

export default Module(STICKER_MODULE, {
  service: StickerModuleService,
})
