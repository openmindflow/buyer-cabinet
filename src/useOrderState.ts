import { useCallback, useEffect, useState } from 'react';
import { DATA_STATE, isStateId, transition, type Event, type StateId } from './domain/status';

const fromUrl = (): StateId => {
  const value = new URLSearchParams(window.location.search).get('state');
  return isStateId(value) ? value : DATA_STATE;
};

/** Состояние заявки живёт в адресе (?state=payment): каждое можно открыть по ссылке, работает «Назад» браузера. */
export function useOrderState() {
  const [state, setState] = useState<StateId>(fromUrl);
  /** Покупатель попросил искать дальше: подтверждаем, что просьбу приняли. */
  const [searchRequested, setSearchRequested] = useState(false);

  useEffect(() => {
    const onPop = () => {
      setState(fromUrl());
      setSearchRequested(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const show = useCallback((next: StateId) => {
    const url = new URL(window.location.href);
    url.searchParams.set('state', next);
    window.history.pushState(null, '', url);
    setState(next);
    setSearchRequested(false);
  }, []);

  /** Действие покупателя: меняет состояние только по таблице переходов. */
  const send = useCallback(
    (event: Event) => {
      show(transition(fromUrl(), event));
      setSearchRequested(event === 'keepSearching');
    },
    [show],
  );

  return { state, searchRequested, show, send };
}
