import AlertaPersonalizado, {
  type DadosAlerta,
} from "../../components/AlertaPersonalizado";
import AudioWaveform from "../../components/AudioWaveform";
import AudioEngine from "../../modules/audio-engine";
import * as Sharing from "expo-sharing";
import Ionicons from "@expo/vector-icons/Ionicons";
import Slider from "@react-native-community/slider";
import * as DocumentPicker from "expo-document-picker";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { obterPasta, salvarRecorte } from "../../armazenamento";
import { selecionarArquivo } from "../../modules/audio-engine/seletor";

export default function AudiosScreen() {
  const router = useRouter();
  const { arquivo: arquivoRecebido, selecao } = useLocalSearchParams<{
    arquivo?: string;
    selecao?: string;
  }>();
  const ultimaSelecao = useRef<string | null>(null);
  const [audio, setAudio] = useState<DocumentPicker.DocumentPickerAsset | null>(
    null,
  );

  const player = useAudioPlayer(null, { updateInterval: 50 });
  const status = useAudioPlayerStatus(player);

  const [alerta, setAlerta] = useState<DadosAlerta | null>(null);

  const [ondas, setOndas] = useState<number[]>([]);
  const [inicio, setInicio] = useState(0);
  const [fim, setFim] = useState(0);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [volume, setVolume] = useState(1);
  const [previa, setPrevia] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [marcador, setMarcador] = useState(false);
  const [exportado, setExportado] = useState<string | null>(null);

  const [formato, setFormato] = useState<"mp3" | "wav">("mp3");
  const [qualidade, setQualidade] = useState(128);
  const [nomeArquivo, setNomeArquivo] = useState("");
  const duracao = status.duration || 0;
  const limiteFade = Math.min(30, Math.max(0, Math.floor(fim - inicio)));
  const iniciando = useRef(false);
  const inicializado = useRef(false);
  const posicaoLimitada = Math.max(
    inicio,
    Math.min(fim, status.currentTime || 0),
  );

  useEffect(() => {
    setFadeIn((v) => Math.min(v, limiteFade));
    setFadeOut((v) => Math.min(v, limiteFade));
  }, [limiteFade]);

  useEffect(() => {
    if (audio && status.isLoaded && duracao > 0 && !inicializado.current) {
      inicializado.current = true;
      setFim(duracao);
    }
  }, [audio, duracao, status.isLoaded]);

  useEffect(() => {
    let ativo = true;
    setOndas([]);

    if (audio && AudioEngine) {
      setMensagem("Analisando audio...");

      AudioEngine.extrairOndas(audio.uri, 100)
        .then((v) => {
          if (ativo) {
            setOndas(v);
            setMensagem("");
          }
        })
        .catch(() => {
          if (ativo) setMensagem("Erro ao extrair ondas.");
        });
    } else {
      setMensagem(audio ? "Ondas reais disponiveis no APK." : "");
    }

    return () => {
      ativo = false;
    };
  }, [audio]);

  useEffect(() => {
    if (iniciando.current) return;
    if (!previa) {
      player.volume = volume;
      return;
    }

    const t = status.currentTime;

    if (t >= fim || status.didJustFinish) {
      player.volume = 0;
      player.pause();
      void player.seekTo(fim);
      setPrevia(false);
      return;
    }

    const a = fadeIn ? Math.max(0, Math.min(1, (t - inicio) / fadeIn)) : 1;

    const b = fadeOut ? Math.max(0, Math.min(1, (fim - t) / fadeOut)) : 1;

    player.volume = Math.min(1, volume * a * b);
  }, [
    previa,
    status.currentTime,
    status.didJustFinish,
    inicio,
    fim,
    fadeIn,
    fadeOut,
    volume,
    player,
  ]);

  async function ouvirTrecho() {
    if (!status.isLoaded || fim <= inicio || iniciando.current || ocupado)
      return;

    if (previa || status.playing) {
      player.pause();
      setPrevia(false);
      return;
    }

    iniciando.current = true;
    try {
      player.pause();
      await player.seekTo(inicio);
      player.volume = fadeIn ? 0 : volume;
      setPrevia(true);
      player.play();
    } catch (e) {
      setPrevia(false);
      setAlerta({ titulo: "Reprodução", mensagem: String(e), tipo: "erro" });
    } finally {
      iniciando.current = false;
    }
  }

  function alterarInicio(valor: number) {
    const novo = Math.max(0, Math.min(valor, fim - 0.1));
    setInicio(novo);
    if (previa && status.currentTime < novo) void player.seekTo(novo);
  }

  function alterarFim(valor: number) {
    setFim(Math.min(duracao, Math.max(valor, inicio + 0.1)));
  }

  async function exportar() {
    if (!audio || ocupado || fim <= inicio) return;

    if (!AudioEngine) {
      setAlerta({
        titulo: "Exportação",
        mensagem: "Disponível no APK.",
        tipo: "info",
      });
      return;
    }

    setOcupado(true);
    player.pause();
    setPrevia(false);

    try {
      const pasta = await obterPasta();

      if (!pasta) {
        setAlerta({
          titulo: "Pasta de armazenamento",
          mensagem: "Configure uma pasta de armazenamento em Ajustes.",
          tipo: "atencao",
        });
        return;
      }

      const uri =
        formato === "mp3"
          ? await AudioEngine.recortarMp3(
              audio.uri,
              inicio,
              fim,
              fadeIn,
              fadeOut,
              volume,
              qualidade,
            )
          : await AudioEngine.recortar(
              audio.uri,
              inicio,
              fim,
              fadeIn,
              fadeOut,
              volume,
            );

      await salvarRecorte(uri, nomeArquivo, formato);

      setExportado(uri);

      setAlerta({
        titulo: "Recorte salvo",
        mensagem: "O áudio foi salvo na pasta de armazenamento configurada.",
        tipo: "sucesso",
        botoes: [
          {
            texto: "Compartilhar",
            onPress: async () => {
              try {
                if (await Sharing.isAvailableAsync()) {
                  await Sharing.shareAsync(uri, {
                    mimeType: formato === "mp3" ? "audio/mpeg" : "audio/wav",
                  });
                }
              } catch (e) {
                setAlerta({
                  titulo: "Erro ao compartilhar",
                  mensagem: String(e),
                  tipo: "erro",
                });
              }
            },
          },
          {
            texto: "OK",
          },
        ],
      });
    } catch (e) {
      setAlerta({ titulo: "Erro", mensagem: String(e), tipo: "erro" });
    } finally {
      setOcupado(false);
    }
  }

  function tempoPreciso(segundos: number) {
    const decimos = Math.round(Math.max(0, segundos) * 10);
    return `${String(Math.floor(decimos / 600)).padStart(2, "0")}:${String(Math.floor(decimos / 10) % 60).padStart(2, "0")}.${decimos % 10}`;
  }

  const carregarAudio = useCallback(
    (arquivo: DocumentPicker.DocumentPickerAsset) => {
      player.pause();
      inicializado.current = false;
      player.replace({ uri: arquivo.uri });

      setInicio(0);
      setFim(0);
      setPrevia(false);
      setExportado(null);
      setNomeArquivo(arquivo.name.replace(/\.[^.]+$/, "") + " - Recorte");
      setAudio(arquivo);
    },
    [player],
  );

  useEffect(() => {
    if (!arquivoRecebido || !selecao || ultimaSelecao.current === selecao)
      return;
    ultimaSelecao.current = selecao;

    try {
      const arquivo = JSON.parse(
        arquivoRecebido,
      ) as DocumentPicker.DocumentPickerAsset;
      if (
        typeof arquivo?.uri !== "string" ||
        typeof arquivo?.name !== "string"
      ) {
        throw new Error("Arquivo de áudio inválido.");
      }
      carregarAudio(arquivo);
    } catch (error) {
      setAlerta({
        titulo: "Erro ao carregar áudio",
        mensagem: error instanceof Error ? error.message : String(error),
        tipo: "erro",
      });
    } finally {
      router.setParams({ arquivo: "", selecao: "" });
    }
  }, [arquivoRecebido, selecao, carregarAudio, router]);

  async function selecionarAudio() {
    try {
      const resultado = await selecionarArquivo({
        type: "audio/*",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (resultado.canceled) return;

      carregarAudio(resultado.assets[0]);
    } catch (error) {
      console.error("ERRO AO SELECIONAR ÁUDIO:", error);

      setAlerta({
        titulo: "Erro ao selecionar áudio",
        mensagem: error instanceof Error ? error.message : String(error),
        tipo: "atencao",
      });
    }
  }

  function removerAudio() {
    player.pause();
    player.replace(null);

    setPrevia(false);
    setExportado(null);
    setAudio(null);
  }

  return (
    <ImageBackground
      source={require("../../assets/images/mp3-fundo.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.tituloContainer}>
          <Image
            source={require("../../assets/images/titulo-audios.png")}
            style={styles.titulo}
            resizeMode="contain"
          />
        </View>

        <ScrollView
          style={styles.rolagem}
          scrollEnabled={!marcador}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.conteudo}
        >
          {!audio && (
            <View style={styles.card}>
              <Ionicons
                name="musical-notes-outline"
                size={48}
                color="#38BDF8"
              />

              <Text style={styles.texto}>Meus áudios</Text>

              <Text style={styles.descricao}>
                Selecione suas músicas e arquivos de áudio.
              </Text>

              <Pressable
                style={styles.botao}
                onPress={selecionarAudio}
                disabled={ocupado}
              >
                <Ionicons
                  name="folder-open-outline"
                  size={22}
                  color="#FFFFFF"
                />

                <Text style={styles.textoBotao}>Selecionar áudio</Text>
              </Pressable>
            </View>
          )}

          {audio && (
            <View style={styles.cardAudio}>
              <View style={styles.cabecalhoAudio}>
                <Text style={[styles.texto, { flex: 1 }]}>Recortar áudio</Text>
                <Pressable
                  onPress={selecionarAudio}
                  disabled={ocupado}
                  style={styles.ferramenta}
                >
                  <Ionicons
                    name="folder-open-outline"
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.tempo}>Trocar</Text>
                </Pressable>
                <Pressable onPress={removerAudio} disabled={ocupado}>
                  <Ionicons
                    name="close-circle-outline"
                    size={25}
                    color="#F87171"
                  />
                </Pressable>
              </View>

              {mensagem ? (
                <Text style={styles.descricao}>{mensagem}</Text>
              ) : null}

              <AudioWaveform
                nomeAudio={audio.name}
                ondas={ondas}
                duracao={duracao}
                inicio={inicio}
                fim={fim}
                posicao={posicaoLimitada}
                fadeIn={fadeIn}
                fadeOut={fadeOut}
                volume={volume}
                onInicioChange={alterarInicio}
                onFimChange={alterarFim}
                onPosicaoChange={(valor) => {
                  if (status.isLoaded && !ocupado) {
                    void player.seekTo(valor);
                  }
                }}
                onArrastando={setMarcador}
              />

              <Pressable
                style={styles.playRecorte}
                onPress={ouvirTrecho}
                disabled={ocupado || !status.isLoaded || fim <= inicio}
              >
                <Ionicons
                  name={status.playing ? "pause" : "play"}
                  size={22}
                  color="#FFFFFF"
                />
                <Text style={styles.textoBotao}>
                  {status.playing ? "Parar prévia" : "Ouvir trecho"}
                </Text>
                <Text style={styles.tempo}>
                  {tempoPreciso(posicaoLimitada)}
                </Text>
              </Pressable>
              <View style={styles.linhaEfeito}>
                <Text style={styles.rotuloEfeito}>Fade In: {fadeIn} s</Text>
                <Slider
                  style={styles.sliderEfeito}
                  minimumValue={0}
                  maximumValue={limiteFade || 1}
                  disabled={limiteFade === 0}
                  step={1}
                  value={fadeIn}
                  onValueChange={(v) => setFadeIn(Math.min(v, limiteFade))}
                  thumbTintColor="#38BDF8"
                />
              </View>

              <View style={styles.linhaEfeito}>
                <Text style={styles.rotuloEfeito}>Fade Out: {fadeOut} s</Text>
                <Slider
                  style={styles.sliderEfeito}
                  minimumValue={0}
                  maximumValue={limiteFade || 1}
                  disabled={limiteFade === 0}
                  step={1}
                  value={fadeOut}
                  onValueChange={(v) => setFadeOut(Math.min(v, limiteFade))}
                  thumbTintColor="#38BDF8"
                />
              </View>

              <View style={styles.linhaEfeito}>
                <Text style={styles.rotuloEfeito}>
                  Volume: {Math.round(volume * 100)}%
                </Text>
                <Slider
                  style={styles.sliderEfeito}
                  minimumValue={0}
                  maximumValue={1}
                  step={0.05}
                  value={volume}
                  onValueChange={setVolume}
                  thumbTintColor="#38BDF8"
                />
              </View>
            </View>
          )}
          {audio && duracao > 0 && (
            <View style={styles.cardAudio}>
              <Text style={styles.texto}>Salvar recorte</Text>
              <Text style={styles.tempo}>Nome do arquivo</Text>
              <TextInput
                style={styles.campoNome}
                value={nomeArquivo}
                onChangeText={setNomeArquivo}
                editable={!ocupado}
                placeholder="Nome do arquivo"
                placeholderTextColor="#94A3B8"
              />
              <Text style={styles.tempo}>Formato</Text>
              <View style={styles.opcoes}>
                {(["mp3", "wav"] as const).map((item) => (
                  <Pressable
                    key={item}
                    disabled={ocupado}
                    onPress={() => setFormato(item)}
                    style={[
                      styles.opcao,
                      formato === item && styles.opcaoAtiva,
                    ]}
                  >
                    <Text style={styles.textoBotao}>{item.toUpperCase()}</Text>
                  </Pressable>
                ))}
              </View>
              {formato === "mp3" && (
                <>
                  <Text style={styles.tempo}>Qualidade: {qualidade} kbps</Text>
                  <View style={styles.opcoes}>
                    {[128, 192, 256, 320].map((item) => (
                      <Pressable
                        key={item}
                        disabled={ocupado}
                        onPress={() => setQualidade(item)}
                        style={[
                          styles.opcao,
                          qualidade === item && styles.opcaoAtiva,
                        ]}
                      >
                        <Text style={styles.textoBotao}>{item}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}
              <Pressable
                style={styles.botao}
                onPress={exportar}
                disabled={ocupado}
              >
                <Text style={styles.textoBotao}>
                  {ocupado
                    ? "Processando..."
                    : "Exportar " + formato.toUpperCase()}
                </Text>
              </Pressable>

              {exportado && (
                <Pressable
                  style={styles.botao}
                  onPress={() =>
                    Sharing.shareAsync(exportado, {
                      mimeType: exportado.endsWith(".mp3")
                        ? "audio/mpeg"
                        : "audio/wav",
                    })
                  }
                >
                  <Text style={styles.textoBotao}>
                    Compartilhar ultimo recorte
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </ScrollView>
        <AlertaPersonalizado alerta={alerta} onFechar={() => setAlerta(null)} />
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  linhaEfeito: { flexDirection: "row", alignItems: "center", minHeight: 34 },
  rotuloEfeito: {
    width: 105,
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    color: "#CBD5E1",
  },
  sliderEfeito: { flex: 1, height: 34 },
  ferramentas: { flexDirection: "row", gap: 8 },
  ferramenta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 34,
    borderRadius: 12,
    backgroundColor: "rgba(7, 17, 31, 0.55)",
  },
  intervalo: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "rgba(7, 17, 31, 0.55)",
  },
  playRecorte: {
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: "#0369A1",
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  campoNome: {
    backgroundColor: "rgba(7, 17, 31, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    borderRadius: 12,
    padding: 8,
    color: "#FFFFFF",
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
  },
  opcoes: { flexDirection: "row", gap: 8 },
  opcao: {
    flex: 1,
    backgroundColor: "rgba(7, 17, 31, 0.55)",
    borderWidth: 1,
    borderColor: "#475569",
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: "center",
  },
  opcaoAtiva: { backgroundColor: "#0369A1", borderColor: "#38BDF8" },
  background: {
    flex: 1,
    backgroundColor: "#07111F",
  },

  container: {
    flex: 1,
    paddingHorizontal: 12,
    backgroundColor: "transparent",
  },

  tituloContainer: {
    alignItems: "center",
    paddingTop: 35,
    paddingBottom: 7,
  },

  titulo: {
    width: "80%",
    height: 52,
  },

  rolagem: {
    flex: 1,
    marginBottom: 70,
  },
  conteudo: {
    gap: 8,
    paddingBottom: 0,
  },

  card: {
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    padding: 20,
    alignItems: "center",
    gap: 10,
  },

  texto: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    color: "#FFFFFF",
  },

  descricao: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#94A3B8",
    textAlign: "center",
  },

  botao: {
    backgroundColor: "#0369A1",
    borderRadius: 13,
    paddingVertical: 8,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    gap: 10,
    marginTop: 2,
  },

  textoBotao: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#FFFFFF",
  },

  cardAudio: {
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    padding: 8,
    gap: 4,
  },

  cabecalhoAudio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  dadosAudio: {
    flex: 1,
    alignItems: "flex-start",
    gap: 4,
  },

  nomeAudio: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#FFFFFF",
  },

  player: {
    gap: 0,
  },

  slider: {
    width: "100%",
    height: 28,
  },

  tempos: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 5,
  },

  tempo: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#CBD5E1",
  },

  controles: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 30,
    marginTop: 4,
    marginBottom: 0,
  },

  botaoControle: {
    width: 50,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },

  botaoPlay: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#0369A1",
    borderWidth: 1,
    borderColor: "#38BDF8",
    alignItems: "center",
    justifyContent: "center",
  },

  segundos: {
    fontFamily: "Poppins_500Medium",
    fontSize: 10,
    color: "#94A3B8",
  },
});
