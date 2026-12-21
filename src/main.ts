import './estilo.css';
import { apresentacao } from './motor';
import { cenaRede } from './cenas/rede';
import { cenaFila } from './cenas/fila';
import { cenaDois } from './cenas/dois';
import { cenaQuadro } from './cenas/quadro';
import { parte1 } from './telas/parte1';

apresentacao([...parte1], { rede: cenaRede, fila: cenaFila, dois: cenaDois, quadro: cenaQuadro });
