import AlertaPersonalizado, {
  type DadosAlerta,
} from "../components/AlertaPersonalizado";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useCallback, useState, useEffect, useMemo } from "react";
import Slider from "@react-native-community/slider";
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTema, type CoresTema } from "../tema";
import { listarRecortes } from "../armazenamento";

export default function RecortesScreen() {
  const router = useRouter();
  const { cores, imagemFundo } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);

  const [arquivos, setArquivos] = useState<string[]>([]);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  const [alerta, setAlerta] = useState<DadosAlerta | null>(null);

  const player = useAudioPlayer(null, {
    updateInterval: 100,
  });

  const status = useAudioPlayerStatus(player);

  const [arrastando, setArrastando] = useState(false);
  const [posicaoManual, setPosicaoManual] = useState(0);

  const duracao = status.duration || 0;

  const posicao = arrastando
    ? posicaoManual
    : Math.min(status.currentTime || 0, duracao);

  function formatarTempo(segundos: number) {
    const total = Math.floor(Math.max(0, segundos || 0));

    const minutos = Math.floor(total / 60);
    const restante = total % 60;

    return `${String(minutos).padStart(2, "0")}:${String(restante).padStart(2, "0")}`;
  }

  useEffect(() => {
    if (status.didJustFinish) {
      player.pause();
      void player.seekTo(0);
      setArrastando(false);
      setPosicaoManual(0);
    }
  }, [status.didJustFinish, player]);

  function nomeArquivo(uri: string) {
    const caminho = decodeURIComponent(uri);
    return caminho.split("/").pop()?.split(":").pop() || "Áudio";
  }

  async function carregar() {
    setCarregando(true);

    try {
      setArquivos(await listarRecortes());
    } catch (e) {
      setAlerta({
        titulo: "Erro",
        mensagem: String(e),
        tipo: "erro",
      });
    } finally {
      setCarregando(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      carregar();

      return () => {
        player.pause();
      };
    }, [player]),
  );

  function reproduzir(uri: string) {
    try {
      if (selecionado === uri) {
        if (status.playing) {
          player.pause();
        } else {
          player.play();
        }
      } else {
        player.replace({ uri });
        setSelecionado(uri);
        player.play();
      }
    } catch (e) {
      setAlerta({
        titulo: "Erro",
        mensagem: String(e),
        tipo: "erro",
      });
    }
  }

  async function compartilhar(uri: string) {
    try {
      const nome = nomeArquivo(uri);
      const destino = FileSystem.cacheDirectory + nome;

      await FileSystem.copyAsync({
        from: uri,
        to: destino,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(destino, {
          mimeType: nome.toLowerCase().endsWith(".mp3")
            ? "audio/mpeg"
            : "audio/wav",
        });
      }
    } catch (e) {
      setAlerta({
        titulo: "Erro ao compartilhar",
        mensagem: String(e),
        tipo: "erro",
      });
    }
  }

  function excluir(uri: string) {
    setAlerta({
      titulo: "Excluir recorte",
      mensagem: `Deseja excluir "${nomeArquivo(uri)}"?`,
      tipo: "excluir",

      botoes: [
        {
          texto: "Cancelar",
          estilo: "cancelar",
        },
        {
          texto: "Excluir",
          estilo: "destrutivo",

          onPress: async () => {
            try {
              if (selecionado === uri) {
                player.pause();
                setSelecionado(null);
              }

              await FileSystem.deleteAsync(uri);
              await carregar();
            } catch (e) {
              setAlerta({
                titulo: "Erro ao excluir",
                mensagem: String(e),
                tipo: "erro",
              });
            }
          },
        },
      ],
    });
  }

  return (
    <ImageBackground
      source={imagemFundo}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.cabecalho}>
          <Pressable style={styles.voltar} onPress={() => router.back()}>
            <Ionicons
              name="arrow-back"
              size={25}
              color={cores.destaque}
            />
          </Pressable>

          <Text style={styles.titulo}>Meus recortes</Text>

          <Pressable style={styles.voltar} onPress={carregar}>
            <Ionicons
              name="refresh-outline"
              size={25}
              color={cores.destaque}
            />
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.conteudo}
        >
          <Text style={styles.contador}>
            {arquivos.length} áudio(s) salvo(s)
          </Text>

          {carregando ? (
            <View style={styles.vazio}>
              <Text style={styles.descricao}>Carregando recortes...</Text>
            </View>
          ) : arquivos.length === 0 ? (
            <View style={styles.vazio}>
              <Ionicons
                name="musical-notes-outline"
                size={45}
                color={cores.destaque}
              />

              <Text style={styles.nome}>Nenhum recorte salvo</Text>

              <Text style={styles.descricao}>
                Seus áudios recortados aparecerão aqui.
              </Text>
            </View>
          ) : (
            arquivos.map((uri) => {
              const nome = nomeArquivo(uri);
              const tocando = selecionado === uri && status.playing;

              return (
                <View key={uri} style={styles.card}>
                  <Pressable
                    style={styles.play}
                    onPress={() => reproduzir(uri)}
                  >
                    <Ionicons
                      name={tocando ? "pause" : "play"}
                      size={25}
                      color={cores.destaque}
                    />
                  </Pressable>

                  <View style={styles.informacoes}>
                    <Text style={styles.nome} numberOfLines={2}>
                      {nome}
                    </Text>

                    <Text style={styles.formato}>
                      {nome.toLowerCase().endsWith(".mp3") ? "MP3" : "WAV"}
                    </Text>

                    {selecionado === uri && (
                      <View style={styles.previa}>
                        <Slider
                          style={styles.barraProgresso}
                          minimumValue={0}
                          maximumValue={duracao || 1}
                          value={posicao}
                          minimumTrackTintColor={cores.destaque}
                          maximumTrackTintColor={cores.borda}
                          thumbTintColor={cores.destaque}
                          disabled={!status.isLoaded || duracao <= 0}
                          onSlidingStart={(valor) => {
                            setPosicaoManual(valor);
                            setArrastando(true);
                          }}
                          onValueChange={(valor) => {
                            setPosicaoManual(valor);
                          }}
                          onSlidingComplete={async (valor) => {
                            try {
                              await player.seekTo(valor);
                            } finally {
                              setArrastando(false);
                            }
                          }}
                        />

                        <View style={styles.tempos}>
                          <Text style={styles.tempo}>
                            {formatarTempo(posicao)}
                          </Text>

                          <Text style={styles.tempo}>
                            {formatarTempo(duracao)}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>

                  <View style={styles.acoes}>
                    <Pressable
                      style={styles.acao}
                      onPress={() => compartilhar(uri)}
                    >
                      <Ionicons
                        name="share-social-outline"
                        size={21}
                        color={cores.destaque}
                      />
                    </Pressable>

                    <Pressable style={styles.acao} onPress={() => excluir(uri)}>
                      <Ionicons
                        name="trash-outline"
                        size={21}
                        color={cores.erro}
                      />
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        <AlertaPersonalizado alerta={alerta} onFechar={() => setAlerta(null)} />
      </SafeAreaView>
    </ImageBackground>
  );
}

const criarEstilos = (cores: CoresTema) => StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: cores.fundo,
  },

  container: {
    flex: 1,
    paddingHorizontal: 12,
    backgroundColor: "transparent",
  },

  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 23,
    paddingBottom: 23,
  },

  titulo: {
    fontFamily: "Poppins_700Bold",
    fontSize: 23,
    color: cores.texto,
  },

  voltar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cores.iconeFundo,
    borderWidth: 1,
    borderColor: cores.borda,
  },

  conteudo: {
    gap: 10,
    paddingBottom: 15,
  },

  contador: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: cores.texto,
    marginBottom: 5,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: cores.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 11,
    gap: 10,
  },

  play: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cores.iconeFundo,
  },

  informacoes: {
    flex: 1,
    gap: 3,
  },

  nome: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: cores.texto,
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: cores.textoSecundario,
    textAlign: "center",
  },

  formato: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: cores.destaque,
  },

  acoes: {
    gap: 10,
  },

  acao: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cores.iconeFundo,
  },

  previa: {
    marginTop: 4,
    gap: 2,
  },

  barraProgresso: {
    width: "100%",
    height: 28,
  },

  tempos: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  tempo: {
    fontFamily: "Poppins_500Medium",
    fontSize: 10,
    color: cores.texto,
  },

  vazio: {
    alignItems: "center",
    backgroundColor: cores.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 25,
    gap: 10,
  },
});
