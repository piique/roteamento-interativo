import './estilo.css';
import { apresentacao } from './motor';
import { cenaRede } from './cenas/rede';
import { cenaFila } from './cenas/fila';
import { cenaDois } from './cenas/dois';
import { cenaQuadro } from './cenas/quadro';
import { cenaModelo } from './cenas/modelo';
import { cenaSuperficie } from './cenas/superficie';
import { parte1 } from './telas/parte1';
import { parte2 } from './telas/parte2';

apresentacao([...parte1, ...parte2], {
  rede: cenaRede, fila: cenaFila, dois: cenaDois, quadro: cenaQuadro, modelo: cenaModelo, superficie: cenaSuperficie,
});
