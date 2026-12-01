
import { useRef, useState } from "react";
import { PanResponder, StyleSheet, View, Text } from "react-native";

type Props = {
  ondas: number[];
  duracao: number;
  inicio: number;
  fim: number;
  posicao: number;
  nomeAudio?: string;
  fadeIn?: number;
  fadeOut?: number;
  volume?: number;
  onInicioChange: (valor: number) => void;
  onFimChange: (valor: number) => void;
  onPosicaoChange?: (valor: number) => void;
  onArrastando?: (valor: boolean) => void;
};

export default function AudioWaveform(props: Props) {
  const {
    ondas,
    duracao,
    inicio,
    fim,
    posicao,
    nomeAudio,
    fadeIn = 0,
    fadeOut = 0,
    volume = 1,
  } = props;

  const [largura, setLargura] = useState(0);

  const [arrastando, setArrastando] = useState<
    "inicio" | "fim" | null
  >(null);

  const [posicaoArrastada, setPosicaoArrastada] = useState<number | null>(null);

  const dados = useRef({ ...props, largura });
  dados.current = { ...props, largura };

  function formatarTempo(valor: number) {
    const total = Math.max(
      0,
      Math.round((Number.isFinite(valor) ? valor : 0) * 10),
    );

    const minutos = Math.floor(total / 600);
    const segundos = Math.floor((total % 600) / 10);
    const decimal = total % 10;

    return (
      String(minutos).padStart(2, "0") +
      ":" +
      String(segundos).padStart(2, "0") +
      "." +
      decimal
    );
  }

  function criarMarcador(tipo: "inicio" | "fim") {
    let valorInicial = 0;

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: () => {
        valorInicial = dados.current[tipo];

        setArrastando(tipo);

        dados.current.onArrastando?.(true);
      },

      onPanResponderMove: (_, gesto) => {
        const atual = dados.current;

        if (atual.largura <= 0 || atual.duracao <= 0) return;

        const deslocamento =
          (gesto.dx / atual.largura) * atual.duracao;

        const valor = valorInicial + deslocamento;

        const minimo = Math.min(0.1, atual.duracao);

        if (tipo === "inicio") {
          atual.onInicioChange(
            Math.max(0, Math.min(valor, atual.fim - minimo)),
          );
        } else {
          atual.onFimChange(
            Math.min(
              atual.duracao,
              Math.max(valor, atual.inicio + minimo),
            ),
          );
        }
      },

      onPanResponderRelease: () => {
        setArrastando(null);

        dados.current.onArrastando?.(false);
      },

      onPanResponderTerminate: () => {
        setArrastando(null);

        dados.current.onArrastando?.(false);
      },
    });
  }

  const marcadorInicio = useRef(
    criarMarcador("inicio"),
  ).current;

  const marcadorFim = useRef(
    criarMarcador("fim"),
  ).current;

  const origemToque = useRef(0);
  const destinoToque = useRef(0);
  const seletorPosicao = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => !!dados.current.onPosicaoChange && dados.current.duracao > 0,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (evento) => {
      const atual = dados.current;
      const x = evento.nativeEvent.locationX;
      origemToque.current = x;
      const valor = Math.max(atual.inicio, Math.min(atual.fim, x / Math.max(1, atual.largura) * atual.duracao));
      destinoToque.current = valor;
      setPosicaoArrastada(valor);
      atual.onArrastando?.(true);
    },
    onPanResponderMove: (_, gesto) => {
      const atual = dados.current;
      const valor = Math.max(atual.inicio, Math.min(atual.fim, (origemToque.current + gesto.dx) / Math.max(1, atual.largura) * atual.duracao));
      destinoToque.current = valor;
      setPosicaoArrastada(valor);
    },
    onPanResponderRelease: () => {
      dados.current.onPosicaoChange?.(destinoToque.current);
      setPosicaoArrastada(null);
      dados.current.onArrastando?.(false);
    },
    onPanResponderTerminate: () => {
      setPosicaoArrastada(null);
      dados.current.onArrastando?.(false);
    },
  })).current;

  function percentual(valor: number) {
    if (duracao <= 0) return 0;

    return Math.max(
      0,
      Math.min(100, (valor / duracao) * 100),
    );
  }

  const inicioPct = percentual(inicio);
  const fimPct = percentual(fim);
  const posicaoPct = percentual(posicaoArrastada ?? posicao);

  const inicioX = (inicioPct / 100) * largura;
  const fimX = (fimPct / 100) * largura;

  const tempoSelecionado = Math.max(0, fim - inicio);

  function limitarPosicao(x: number, tamanho: number) {
    return Math.max(
      0,
      Math.min(x - tamanho / 2, largura - tamanho),
    );
  }

  return (
    <View style={styles.container}>
      <View
        style={styles.grafico}
        onLayout={(evento) =>
          setLargura(evento.nativeEvent.layout.width)
        }
      >
        {ondas.length === 0 ? (
          <Text style={styles.mensagem}>
            Ondas sonoras indisponíveis
          </Text>
        ) : (
          <>
            <View
              pointerEvents="none"
              style={[
                styles.selecao,
                {
                  left: `${inicioPct}%`,
                  width: `${Math.max(0, fimPct - inicioPct)}%`,
                },
              ]}
            />

            {nomeAudio ? (
              <Text
                pointerEvents="none"
                numberOfLines={1}
                style={styles.nomeAudio}
              >
                {nomeAudio}
              </Text>
            ) : null}

            <View style={styles.ondas} pointerEvents="none">
              {ondas.map((amplitude, index) => {
                const tempo =
                  ((index + 0.5) / ondas.length) * duracao;

                const selecionado =
                  tempo >= inicio && tempo <= fim;

                let ganho = 1;

                if (selecionado) {
                  const tempoInicio = tempo - inicio;
                  const tempoFim = fim - tempo;

                  const ganhoFadeIn =
                    fadeIn > 0
                      ? Math.min(1, tempoInicio / fadeIn)
                      : 1;

                  const ganhoFadeOut =
                    fadeOut > 0
                      ? Math.min(1, tempoFim / fadeOut)
                      : 1;

                  ganho =
                    Math.max(0, ganhoFadeIn) *
                    Math.max(0, ganhoFadeOut) *
                    volume;
                }

                const amplitudeFinal = Math.max(
                  0,
                  Math.min(1, amplitude * ganho),
                );

                return (
                  <View key={index} style={styles.coluna}>
                    <View
                      style={[
                        styles.barra,
                        {
                          height: Math.max(
                            1,
                            amplitudeFinal * 42,
                          ),
                          backgroundColor: selecionado
                            ? "#38BDF8"
                            : "#475569",
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>

            <Text
              pointerEvents="none"
              style={styles.duracao}
            >
              {formatarTempo(tempoSelecionado)}
            </Text>

            <View
              pointerEvents="none"
              style={[
                styles.posicao,
                { left: `${posicaoPct}%` },
              ]}
            />

            <View
              {...seletorPosicao.panHandlers}
              style={[StyleSheet.absoluteFill, { zIndex: 5 }]}
            />

            <View
              {...marcadorInicio.panHandlers}
              style={[
                styles.areaMarcador,
                { left: `${inicioPct}%` },
                arrastando === "inicio" &&
                  styles.marcadorAtivo,
              ]}
            >
              <View
                pointerEvents="none"
                style={[
                  styles.marcador,
                  styles.marcadorInicio,
                ]}
              >
                <View style={styles.ponto} />
                <View style={styles.ponto} />
                <View style={styles.ponto} />
              </View>
            </View>

            <View
              {...marcadorFim.panHandlers}
              style={[
                styles.areaMarcador,
                { left: `${fimPct}%` },
                arrastando === "fim" &&
                  styles.marcadorAtivo,
              ]}
            >
              <View
                pointerEvents="none"
                style={[
                  styles.marcador,
                  styles.marcadorFim,
                ]}
              >
                <View style={styles.ponto} />
                <View style={styles.ponto} />
                <View style={styles.ponto} />
              </View>
            </View>

            {arrastando !== null && (
              <View
                pointerEvents="none"
                style={[
                  styles.balao,
                  {
                    left: limitarPosicao(
                      arrastando === "inicio"
                        ? inicioX
                        : fimX,
                      70,
                    ),
                  },
                ]}
              >
                <Text style={styles.textoBalao}>
                  {formatarTempo(
                    arrastando === "inicio" ? inicio : fim,
                  )}
                </Text>
              </View>
            )}
          </>
        )}
      </View>

      {ondas.length > 0 && (
        <View style={styles.horarios}>
          <Text
            style={[
              styles.horario,
              {
                left: limitarPosicao(inicioX, 68),
              },
            ]}
          >
            {formatarTempo(inicio)}
          </Text>

          <Text
            style={[
              styles.horario,
              {
                left: Math.max(
                  limitarPosicao(fimX, 68),
                  Math.min(
                    largura - 68,
                    limitarPosicao(inicioX, 68) + 68,
                  ),
                ),
                top: fimX - inicioX < 68 ? 18 : 0,
              },
            ]}
          >
            {formatarTempo(fim)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 4,
  },

  grafico: {
    height: 88,
    backgroundColor: "rgba(7, 17, 31, 0.65)",
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
    justifyContent: "center",
    position: "relative",
  },

  nomeAudio: {
    position: "absolute",
    top: 7,
    left: 12,
    right: 12,
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    color: "#E2E8F0",
    textAlign: "center",
    zIndex: 2,
  },

  ondas: {
    flexDirection: "row",
    alignItems: "center",
    height: "100%",
    width: "100%",
  },

  coluna: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  barra: {
    width: "55%",
    borderRadius: 1,
  },

  selecao: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(56, 189, 248, 0.13)",
  },

  areaMarcador: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 30,
    marginLeft: -15,
    alignItems: "center",
    zIndex: 10,
  },

  marcador: {
    width: 7,
    height: "100%",
    backgroundColor: "#38BDF8",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },

  marcadorInicio: {
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
  },

  marcadorFim: {
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
  },

  marcadorAtivo: {
    zIndex: 20,
  },

  ponto: {
    width: 2.5,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: "#0C304A",
  },

  posicao: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "#FFFFFF",
  },

  duracao: {
    position: "absolute",
    bottom: 5,
    left: 0,
    right: 0,
    textAlign: "center",
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    color: "#E2E8F0",
  },

  horarios: {
    height: 36,
    marginTop: 5,
    position: "relative",
  },

  horario: {
    position: "absolute",
    width: 68,
    textAlign: "center",
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    color: "#CBD5E1",
  },

  balao: {
    position: "absolute",
    top: -28,
    width: 70,
    height: 23,
    borderRadius: 5,
    backgroundColor: "#38BDF8",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 30,
  },

  textoBalao: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    color: "#07111F",
  },

  mensagem: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
  },
});
