import { meal } from '../game/needs';
import { Button, Stack, Typography } from '@mui/material';
import { SFX } from '../game/audio';
import { GOODS, UPS, type Good } from '../game/data';
import { callDonkey } from '../game/hero';
import { cap, coins, filled, gift, has, P, S, save } from '../game/state';
import { hud, toast } from '../game/store';
import { bond, gain, good, pay, sin, take } from '../game/soul';
import { breadPrice, trust } from '../game/story/memory';
import { Grid, Info, Note } from './kit';
import { useSave } from './useSave';

export function Sell({ rate }: { rate: number }) {
  const s = useSave();
  const far = rate > 1;
  const k0 = trust(far);
  const trader = far ? 'gla' : 'tro';
  const price = (k: Good) => Math.max(1, Math.round(GOODS[k][1] * rate * (1 + k0)));
  const percent = Math.round(Math.abs(k0) * 100);
  const goods = (Object.entries(s.inv) as [Good, number][]).filter(([k, n]) => n > 0 && k !== 'bread' && k !== 'stone');
  const sum = goods.reduce((a, [k, n]) => a + n * price(k), 0);
  const cheat = Math.ceil(sum * 1.6);
  const clear = () => goods.forEach(([k]) => (S.inv[k] = 0));
  if (!sum)
    return (
      <Typography>
        Продавать пока нечего. Жни пшеницу на поле, собирай грибы и сухие деревья в лесу, лови рыбу с причала.
      </Typography>
    );
  return (
    <Stack sx={{ gap: 2 }}>
      {percent > 2 && (
        <Typography>
          {k0 > 0
            ? `Здесь о тебе говорят хорошее, поэтому платят больше на ${percent} %.`
            : `Здесь помнят обиды, поэтому платят меньше на ${percent} %.`}
        </Typography>
      )}
      <Grid>
        {goods.map(([k, n]) => (
          <Info key={k} title={`${GOODS[k][0]}: ${n}`}>
            <Note>По {coins(price(k))}</Note>
          </Info>
        ))}
      </Grid>
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.25 }}>
        <Button
          onClick={() => {
            clear();
            gain(sum);
            if (!S.d.fair) {
              S.d.fair = 1;
              bond(trader, 1);
              good('fair', 'Честная торговля', 1);
            }
          }}
        >
          Продать честно: {coins(sum)}
        </Button>
        <Button
          color="secondary"
          onClick={() => {
            clear();
            gain(cheat);
            bond(trader, -2);
            sin('lie', 'Обвес на рынке', 7);
          }}
        >
          Подложить гирьку: {coins(cheat)}
        </Button>
      </Stack>
    </Stack>
  );
}

export function Buy() {
  const s = useSave();
  const bread = breadPrice();
  const buyBread = () => {
    if (filled() >= cap()) return toast('Корзина полна');
    if (!pay(bread)) return;
    S.inv.bread = (S.inv.bread ?? 0) + Math.min(gift('vin') ? 2 : 1, cap() - filled());
    hud();
  };
  const eat = () => {
    take('bread');
    meal(60);
    toast('Вкусно. Минуту бежишь быстрее.');
  };
  const buy = (u: (typeof UPS)[number]) => {
    if (!pay(u.pr)) return;
    S.up[u.id] = 1;
    SFX.good();
    toast(u.name + ': теперь твоё', 'good');
    if (u.id === 'donkey' || (u.id === 'cart' && !P.ride)) callDonkey();
    save();
    hud();
  };
  return (
    <Grid>
      <Info title="Хлеб">
        <Note>
          Можно съесть или отдать голодному. Есть: {s.inv.bread ?? 0}.
          {gift('vin') && ' Ради святого Винсента дают два по цене одного.'}
          {s.r.mill === 'bad' && ' Мука отсырела, хлеб подорожал.'}
          {(s.r.mill === 'good' || s.r.mill === 'fixed') && ' Мельница работает, хлеб дешёвый.'}
        </Note>
        <Stack direction="row" sx={{ gap: 1 }}>
          <Button onClick={buyBread}>{coins(bread)}</Button>
          {has('bread') && (
            <Button color="secondary" onClick={eat} sx={{ bgcolor: 'secondary.dark' }}>
              Съесть
            </Button>
          )}
        </Stack>
      </Info>
      {UPS.map((u) => (
        <Info key={u.id} title={u.name}>
          <Note>{u.txt}</Note>
          {s.up[u.id] ? (
            <Note>
              <b>Куплено</b>
            </Note>
          ) : u.need && !s.up[u.need] ? (
            <Note>Сначала купи ослика</Note>
          ) : (
            <Button onClick={() => buy(u)}>{coins(u.pr)}</Button>
          )}
        </Info>
      ))}
    </Grid>
  );
}
