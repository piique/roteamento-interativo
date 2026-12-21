import './estilo.css';
import { apresentacao } from './motor';
import { cenaRede } from './cenas/rede';
import { cenaFila } from './cenas/fila';
import { cenaDois } from './cenas/dois';
import { cenaQuadro } from './cenas/quadro';
import { cenaModelo } from './cenas/modelo';
import { cenaSuperficie } from './cenas/superficie';
import { cenaTangentes } from './cenas/tangentes';
import { cenaConvergencia } from './cenas/convergencia';
import { parte1 } from './telas/parte1';
import { parte2 } from './telas/parte2';
import { parte3 } from './telas/parte3';
import { parte4 } from './telas/parte4';
import { parte5 } from './telas/parte5';

apresentacao([...parte1, ...parte2, ...parte3, ...parte4, ...parte5], {
  rede: cenaRede, fila: cenaFila, dois: cenaDois, quadro: cenaQuadro, modelo: cenaModelo, superficie: cenaSuperficie,
  tangentes: cenaTangentes, convergencia: cenaConvergencia,
});
