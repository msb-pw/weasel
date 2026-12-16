import { KindEditor } from '@weasel-js/prefs-editor';
import s from './KindEditorDemo.module.css';

export function KindEditorDemo() {
  return (
    <div className={s.demo}>
      <KindEditor startOn="enum" />
    </div>
  );
}
