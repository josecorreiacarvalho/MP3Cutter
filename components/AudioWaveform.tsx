import { useRef, useState } from "react";
import { PanResponder, StyleSheet, View, Text } from "react-native";

type Props = {
  ondas: number[];
  duracao: number;
  inicio: number;
  fim: number;
  posicao: number;
  fadeIn?: number;
  fadeOut?: number;
  volume?: number;
  onInicioChange: (valor: number) => void;
  onFimChange: (valor: number) => void;
  onArrastando?: (valor: boolean) => void;
};

export default function AudioWaveform(props: Props) {
  const {
    ondas,
    duracao,
    inicio,
    fim,
    posicao,
    fadeIn = 0,
    fadeOut = 0,
    volume = 1,
  } = props;

  const [largura, setLargura] = useState(0);

  const dados = useRef({ ...props, largura });
  dados.current = { ...props, largura };

  function criarMarcador(tipo: "inicio" | "fim") {
    let valorInicial = 0;

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: () => {
        valorInicial = dados.current[tipo];
        dados.current.onArrastando?.(true);
      },

      onPanResponderMove: (_, gesto) => {
        const atual = dados.current;

        if (atual.largura <= 0 || atual.duracao <= 0) return;

        const deslocamento = (gesto.dx / atual.largura) * atual.duracao;

        const valor = valorInicial + deslocamento;
        const minimo = Math.min(0.1, atual.duracao);

        if (tipo === "inicio") {
          atual.onInicioChange(
            Math.max(0, Math.min(valor, atual.fim - minimo)),
          );
        } else {
          atual.onFimChange(
            Math.min(atual.duracao, Math.max(valor, atual.inicio + minimo)),
          );
        }
      },

      onPanResponderRelease: () => {
        dados.current.onArrastando?.(false);
      },

      onPanResponderTerminate: () => {
        dados.current.onArrastando?.(false);
      },
    });
  }

  const marcadorInicio = useRef(criarMarcador("inicio")).current;

  const marcadorFim = useRef(criarMarcador("fim")).current;

  function percentual(valor: number) {
    if (duracao <= 0) return 0;

    return Math.max(0, Math.min(100, (valor / duracao) * 100));
  }

  const inicioPct = percentual(inicio);
  const fimPct = percentual(fim);
  const posicaoPct = percentual(posicao);

  return (
    <View style={styles.container}>
      <View
        style={styles.grafico}
        onLayout={(evento) => setLargura(evento.nativeEvent.layout.width)}
      >
        {ondas.length === 0 ? (
          <Text style={styles.mensagem}>Ondas sonoras indisponíveis</Text>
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

            <View style={styles.ondas} pointerEvents="none">
              {ondas.map((amplitude, index) => {
                const tempo = ((index + 0.5) / ondas.length) * duracao;

                const selecionado = tempo >= inicio && tempo <= fim;

                let ganho = 1;

                if (selecionado) {
                  const tempoInicio = tempo - inicio;
                  const tempoFim = fim - tempo;

                  const ganhoFadeIn =
                    fadeIn > 0 ? Math.min(1, tempoInicio / fadeIn) : 1;

                  const ganhoFadeOut =
                    fadeOut > 0 ? Math.min(1, tempoFim / fadeOut) : 1;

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
                          height: Math.max(1, amplitudeFinal * 95),
                          backgroundColor: selecionado ? "#38BDF8" : "#475569",
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>

            <View
              pointerEvents="none"
              style={[styles.posicao, { left: `${posicaoPct}%` }]}
            />

            <View
              {...marcadorInicio.panHandlers}
              style={[styles.areaMarcador, { left: `${inicioPct}%` }]}
            >
              <View style={styles.marcador}>
                <View style={styles.alca}>
                  <View style={styles.risco} />
                  <View style={styles.risco} />
                </View>
              </View>
            </View>

            <View
              {...marcadorFim.panHandlers}
              style={[styles.areaMarcador, { left: `${fimPct}%` }]}
            >
              <View style={styles.marcador}>
                <View style={styles.alca}>
                  <View style={styles.risco} />
                  <View style={styles.risco} />
                </View>
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },

  grafico: {
    height: 120,
    backgroundColor: "rgba(7, 17, 31, 0.65)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
    justifyContent: "center",
    position: "relative",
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
    width: "75%",
    borderRadius: 2,
  },

  selecao: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(56, 189, 248, 0.15)",
  },

  areaMarcador: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 32,
    marginLeft: -16,
    alignItems: "center",
    zIndex: 10,
  },

  marcador: {
    width: 3,
    height: "100%",
    backgroundColor: "#38BDF8",
    justifyContent: "center",
    alignItems: "center",
  },

  alca: {
    width: 16,
    height: 36,
    borderRadius: 5,
    backgroundColor: "#38BDF8",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 3,
  },

  risco: {
    width: 2,
    height: 18,
    borderRadius: 1,
    backgroundColor: "#07111F",
  },

  posicao: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    marginLeft: -1,
    backgroundColor: "#FFFFFF",
  },

  mensagem: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: "#94A3B8",
    textAlign: "center",
  },
});
