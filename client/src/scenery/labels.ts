import { useLang } from '../i18n.tsx';
import type { Festival } from './calendar.ts';

export function useSceneLabels() {
  const { t } = useLang();
  const festivalNames: Record<Festival, string> = {
    'new-year': t('ปีใหม่', 'New Year'),
    'chinese-new-year': t('ตรุษจีน', 'Chinese New Year'),
    valentine: t('วาเลนไทน์', 'Valentine’s Day'),
    songkran: t('สงกรานต์', 'Songkran'),
    tanabata: t('ทานาบาตะ', 'Tanabata'),
    halloween: t('ฮาโลวีน', 'Halloween'),
    'loy-krathong': t('ลอยกระทง', 'Loy Krathong'),
    christmas: t('คริสต์มาส', 'Christmas'),
  };
  const names = {
    auto: t('อัตโนมัติ', 'Auto'),
    spring: t('ใบไม้ผลิ', 'Spring'),
    summer: t('ร้อน', 'Summer'),
    autumn: t('ใบไม้ร่วง', 'Autumn'),
    winter: t('หนาว', 'Winter'),
    minimal: t('เรียบง่าย', 'Minimal'),
  };
  return { names, festivalNames };
}
