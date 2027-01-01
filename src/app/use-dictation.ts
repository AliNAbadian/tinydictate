import { useEffect, useRef, useState } from 'react';
import { useSpeech } from '@/features/dictation/hooks/use-speech';
import { activeTarget, checkTarget, updateTarget, releaseTarget, type Target } from '@/features/field/model/target';

import {microphonePermission,openMicrophonePermissionPage} from '@/features/dictation/model/microphone';

const OPTIONAL_FIELD = 'Select a text field on the page';

export function useDictation() {
  const [language, setLanguage] = useState<'fa' | 'en'>('fa');
  const [transcript, setTranscript] = useState('');
  const [targetLabel, setTargetLabel] = useState(OPTIONAL_FIELD);
  const [error, setError] = useState('');
  const [locking, setLocking] = useState(false);
  const target = useRef<Target | null>(null);
  const tabId = useRef<number | null>(null);
  const pending = useRef<string | null>(null);
  const sending = useRef(false);
  const armed = useRef(false);
  const finishing = useRef(false);
  const finalReady = useRef(false);
  const revision = useRef(0);
  const startInProgress = useRef(false);

  function dropTarget() {
    const old = target.current;
    target.current = null;
    pending.current = null;
    if (old) void releaseTarget(old);
  }

  async function flush() {
    if (sending.current) return;
    sending.current = true;
    try {
      while (target.current && pending.current !== null) {
        const t = target.current;
        const next = pending.current;
        pending.current = null;
        try {
          await updateTarget(t, next);
        } catch (e) {
          if (target.current?.id === t.id) {
            dropTarget();
            speech.pauseSegment();
            setError(e instanceof Error ? e.message : 'Field unavailable.');
            setTargetLabel(OPTIONAL_FIELD);
          }
        }
      }
    } finally {
      sending.current = false;
      if (finishing.current && finalReady.current && pending.current === null) {
        dropTarget();
        finishing.current = false;
        finalReady.current = false;
        setTargetLabel('Dictation complete');
      }
    }
  }

  const speech = useSpeech(text => {
    if (!target.current || !text.trim()) return;
    setTranscript(text);
    pending.current = text;
    void flush();
  });

  async function selectField(available: boolean, sourceTab: number) {
    if (sourceTab !== tabId.current || finishing.current) return;
    const version = ++revision.current;
    if (!armed.current) {
      setTargetLabel(available ? 'Text field selected' : OPTIONAL_FIELD);
      setError('');
      return;
    }
    speech.pauseSegment();
    dropTarget();
    setTranscript('');
    setError('');
    if (!available) {
      setTargetLabel('Paused · select a writable text field');
      return;
    }
    try {
      const t = await activeTarget(sourceTab);
      if (version !== revision.current || !armed.current || finishing.current) {
        void releaseTarget(t);
        return;
      }
      target.current = t;
      setTargetLabel(t.kind === 'editable' ? 'Rich text editor selected' : 'Text field selected');
      speech.resumeSegment();
    } catch (e) {
      if (version !== revision.current) return;
      setTargetLabel(OPTIONAL_FIELD);
      setError(e instanceof Error ? e.message : 'Field unavailable.');
    }
  }

  const selectRef = useRef(selectField);
  selectRef.current = selectField;
  const stopRef = useRef(speech.stop);
  stopRef.current = speech.stop;

  useEffect(() => {
    let alive = true;
    async function init() {
      const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
      if (!alive || tab?.id === undefined) return;
      tabId.current = tab.id;
      try {
        const available = await checkTarget(tab.id,tab.url);
        if (alive && tabId.current === tab.id && !armed.current) {
          setTargetLabel(available ? 'Text field selected' : OPTIONAL_FIELD);
        }
      } catch { /* Toolbar injection may still be starting. */ }
    }
    const fieldListener = (message: {type?: string; available?: boolean}, sender: chrome.runtime.MessageSender) => {
      if (message.type === 'tiny-field-changed' && sender.tab?.id !== undefined) {
        void selectRef.current(!!message.available, sender.tab.id);
      }
    };
    const tabListener = (info: {tabId: number}) => {
      if (info.tabId === tabId.current) return;
      ++revision.current;
      const wasArmed = armed.current;
      armed.current = false;
      finishing.current = false;
      dropTarget();
      tabId.current = info.tabId;
      if (wasArmed) stopRef.current();
      setTargetLabel(OPTIONAL_FIELD);
      if (wasArmed) setError('Tab changed. Dictation stopped; open TinyDictate on the new tab.');
      void init();
    };
    chrome.runtime.onMessage?.addListener(fieldListener);
    chrome.tabs.onActivated.addListener(tabListener);
    void init();
    return () => {
      alive = false;
      ++revision.current;
      armed.current = false;
      chrome.runtime.onMessage?.removeListener(fieldListener);
      chrome.tabs.onActivated.removeListener(tabListener);
      dropTarget();
    };
  }, []);

  useEffect(() => {
    if (!speech.recording && !speech.loading && finishing.current) {
      finalReady.current = true;
      void flush();
    } else if (!speech.recording && !speech.loading && !locking && armed.current && !startInProgress.current) {
      armed.current = false;
      dropTarget();
      setTargetLabel(OPTIONAL_FIELD);
    }
  }, [speech.recording, speech.loading, locking]);

  async function start() {
    if (startInProgress.current || armed.current || speech.recording || speech.loading) return;
    startInProgress.current = true;
    setLocking(true);
    setError('');
    setTranscript('');
    try {
      if (location.protocol==='chrome-extension:') {
        const permission=await microphonePermission();
        if (permission === 'prompt' || permission === 'denied') {
          setError('Enable microphone access in the new TinyDictate tab, then return and start dictation.');
          await openMicrophonePermissionPage();
          return;
        }
      }
      const t = await activeTarget();
      tabId.current = t.tabId;
      target.current = t;
      armed.current = true;
      setTargetLabel(t.kind === 'editable' ? 'Rich text editor selected' : 'Text field selected');
      await speech.start(language);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start');
      armed.current = false;
      dropTarget();
    } finally {
      startInProgress.current = false;
      setLocking(false);
    }
  }

  function stop() {
    ++revision.current;
    armed.current = false;
    finishing.current = true;
    finalReady.current = false;
    speech.stop();
  }

  return { language, setLanguage, transcript, targetLabel, error, locking, speech, start, stop };
}
