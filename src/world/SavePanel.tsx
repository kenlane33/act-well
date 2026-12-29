import { useEffect, useMemo, useState } from 'react'
import qrcode from 'qrcode-generator'
import { sfx } from '../engine/audio'
import { decode, encode, join, tally } from '../save'
import { backup, hasBackup, pickSaved, restore, touchy, useGame, type Saved } from '../store'
import { Sheet } from './Panels'

/** A web page of its own, so that a link can be scanned and opened on another device. */
const linkable = () => /^https?:$/.test(location.protocol) && window.top === window && !/^(localhost|127\.)/.test(location.hostname)
const counts = (s: Saved) => { const t = tally(s); return `${t.steps} ${t.steps === 1 ? 'chamber' : 'chambers'}, ${t.duels} ${t.duels === 1 ? 'guardian' : 'guardians'} and ${t.fish} island moonfish` }

/** Reads a code out of a link opened on this device, then cleans the address bar. */
export function takeLink() {
  const m = /#p-([0-9A-Za-z-]+)/.exec(location.hash)
  if (!m) return
  try { history.replaceState(null, '', location.pathname + location.search) } catch { /* some hosts forbid it */ }
  const s = decode(m[1])
  if (s) useGame.setState({ incoming: s, panel: 'save' }); else useGame.getState().say('That link was incomplete, so nothing was loaded.')
}

export function SavePanel() {
  const g = useGame(), code = useMemo(() => encode(pickSaved(g)), [g.progress, g.fish, g.owned, g.earned, g.memory, g.coat, g.cape, g.hat, g.nights])
  const [text, setText] = useState(''), [copied, setCopied] = useState<string | null>(null), [note, setNote] = useState<string | null>(null), [undo, setUndo] = useState(hasBackup())
  const typed = useMemo(() => (text.trim() ? decode(text) : null), [text]), found = g.incoming ?? typed
  const link = linkable() ? location.origin + location.pathname + '#p-' + code : null
  const qr = useMemo(() => { if (!link) return null; const q = qrcode(0, 'L'); q.addData(link); q.make(); return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) }, [link])
  useEffect(() => () => { useGame.setState({ incoming: null }) }, [])
  const copy = async (t: string, what: string) => { try { await navigator.clipboard.writeText(t); setCopied(what); sfx('good') } catch { document.querySelector<HTMLTextAreaElement>('#code')?.select(); setCopied('Copying was blocked here. The code is selected, so copy it by hand.') } }
  const load = () => { if (!found) return; backup(); useGame.setState({ ...join(pickSaved(useGame.getState()), found), incoming: null }); setText(''); setUndo(true); sfx('relic'); setNote(`Done. This device now has ${counts(pickSaved(useGame.getState()))}.`) }
  const loading = (
    <section className="save-part">
      <h2>{g.incoming ? 'Progress found in this link' : 'Bring progress here'}</h2>
      {!g.incoming && <><label htmlFor="load">Paste a code from another device</label><textarea id="load" rows={3} spellCheck={false} autoCapitalize="characters" autoCorrect="off" value={text} onChange={e => { setText(e.target.value); setNote(null) }} /></>}
      {found ? <><p>This code holds {counts(found)}. It will be joined with what is already here. Nothing on this device is lost.</p><button className="btn" onClick={load}>Join it with this device</button></>
        : text.trim() && <p className="late">That code is not complete yet. Check that all of it was copied.</p>}
      {note && <p className="say good" role="status">{note}</p>}
      {undo && !found && <button className="link" onClick={() => { if (restore()) { setNote('Put back the way it was.'); sfx('tap') } }}>Undo the last load or erase</button>}
    </section>
  )
  return (
    <Sheet title="Save and move" wide>
      <p>Everything you do is saved in this browser as you go. To carry it to another device, use your code.</p>
      <div className="save">
        {g.incoming && loading}
        <section className="save-part">
          <h2>Your code</h2>
          <textarea id="code" readOnly rows={6} value={code} onFocus={e => e.target.select()} aria-label="Your progress code" />
          <div className="row"><button className="btn" onClick={() => copy(code, 'Code copied.')}>Copy the code</button>{link && <button className="btn quiet" onClick={() => copy(link, 'Link copied.')}>Copy as a link</button>}</div>
          {copied && <p role="status">{copied}</p>}
          {qr && <div className="qr"><div dangerouslySetInnerHTML={{ __html: qr }} /><p>Point your phone’s camera here to open the game there with this progress.</p></div>}
          <p className="fmt">The code is a snapshot. Make a new one after you play some more. Your essay text stays on this device.</p>
        </section>
        {!g.incoming && loading}
      </div>
      {touchy() && <p className="fmt">On an iPhone or iPad, add the game to your Home Screen, open it from there, and paste your code into that copy. Safari can clear a website’s saved data if you do not visit it for a week, and Home Screen apps are kept separately from Safari.</p>}
    </Sheet>
  )
}
