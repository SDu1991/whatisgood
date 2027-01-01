/** Книга у входа в храм: через неё входят в притчи и жизни святых. */
import { sc } from '../core/render';
import { V3 } from '../core/shapes';
import { tales } from '../talk';
import { part } from '../world/creatures';
import { circ, FY } from '../world/layout';
import { BOOK, it } from './spots';

const [x, z] = BOOK;
sc.add(
  part(
    (b) => {
      b.cyl(0.34, 0.46, 0.16, 0, 0.08, 0, 0xa8734c, 26);
      b.lathe(
        [
          [0.12, 0],
          [0.09, 0.3],
          [0.14, 0.55],
          [0.08, 0.95],
        ],
        0,
        0.14,
        0,
        0xb98a5c,
        { n: 22 },
      );
      b.box(0.95, 0.07, 0.66, 0, 1.14, 0, 0xa8734c, 0.42, 0, 0, 0.02, 0.03);
      b.box(0.86, 0.07, 0.56, 0, 1.2, 0.02, 0xd9667a, 0.42, 0, 0, 0.02, 0.03);
      for (const s of [-1, 1]) {
        b.ball(1, s * 0.2, 1.245, 0.03, 0xfffaf0, V3(0.2, 0.05, 0.25), 4, 0, { rx: 0.42 });
        for (let k = 0; k < 5; k++)
          b.box(0.27, 0.008, 0.016, s * 0.2, 1.335 - k * 0.032, -0.1 + k * 0.066, 0xc9a88c, 0.42, 0, 0, 0, 0.003);
      }
      b.box(0.05, 0.02, 0.62, 0, 1.28, 0.05, 0xffd25a, 0.42, 0, 0, 0, 0.008);
    },
    x,
    FY,
    z,
  ),
);
circ(x, z, 0.45);
it(x, z, 2.2, () => 'Открыть книгу притч', tales);
