import AudioWaveform from "../../components/AudioWaveform";
import AudioEngine from "../../modules/audio-engine";
import * as Sharing from "expo-sharing";
import Ionicons from "@expo/vector-icons/Ionicons";
import Slider from "@react-native-community/slider";
import * as DocumentPicker from "expo-document-picker";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AudiosScreen() {
  const [audio, setAudio] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  const [arrastando, setArrastando] = useState(false);
  const [posicao, setPosicao] = useState(0);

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

  const duracao = status.duration || 0;

  useEffect(() => {
    if (audio && duracao > 0) setFim(duracao);
  }, [audio, duracao]);

  useEffect(() => {
    let ativo = true;
    setOndas([]);

    if (audio && AudioEngine) {
      setMensagem("Analisando audio...");

      AudioEngine.extrairOndas(audio.uri, 100)
        .then(v => {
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

    return () => { ativo = false; };
  }, [audio]);

  useEffect(() => {
    if (!previa) {
      player.volume = volume;
      return;
    }

    const t = status.currentTime;

    if (t >= fim || status.didJustFinish) {
      player.pause();
      setPrevia(false);
      return;
    }

    const a = fadeIn
      ? Math.max(0, Math.min(1, (t - inicio) / fadeIn))
      : 1;

    const b = fadeOut
      ? Math.max(0, Math.min(1, (fim - t) / fadeOut))
      : 1;

    player.volume = Math.min(1, volume * a * b);

  }, [previa, status.currentTime, status.didJustFinish,
      inicio, fim, fadeIn, fadeOut, volume, player]);

  async function ouvirTrecho() {
    if (!status.isLoaded || fim <= inicio) return;

    if (previa) {
      player.pause();
      setPrevia(false);
      return;
    }

    player.pause();
    await player.seekTo(inicio);
    player.volume = fadeIn ? 0 : volume;
    setPrevia(true);
    player.play();
  }

  async function exportar() {
    if (!audio || ocupado || fim <= inicio) return;

    if (!AudioEngine) {
      Alert.alert("Exportacao", "Disponivel no APK.");
      return;
    }

    setOcupado(true);
    player.pause();
    setPrevia(false);

    try {
      const uri = await AudioEngine.recortar(
        audio.uri, inicio, fim, fadeIn, fadeOut, volume
      );

      setExportado(uri);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "audio/wav" });
      } else {
        Alert.alert("Recorte salvo", uri);
      }

    } catch (e) {
      Alert.alert("Erro", String(e));
    } finally {
      setOcupado(false);
    }
  }

  function formatarTempo(segundos: number) {
    const total = Math.floor(
      Number.isFinite(segundos) ? Math.max(0, segundos) : 0
    );

    const minutos = Math.floor(total / 60);
    const restante = total % 60;

    return `${String(minutos).padStart(2, "0")}:${String(
      restante
    ).padStart(2, "0")}`;
  }

  async function selecionarAudio() {
    try {
      const resultado = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (resultado.canceled) return;

      const arquivo = resultado.assets[0];

      player.pause();
      player.replace({ uri: arquivo.uri });

      setPosicao(0);
      setArrastando(false);
      setInicio(0);
      setFim(0);
      setPrevia(false);
      setExportado(null);
      setAudio(arquivo);
    } catch {
      Alert.alert(
        "Atenção",
        "Não foi possível selecionar o áudio."
      );
    }
  }

  async function alternarReproducao() {
    if (!audio || !status.isLoaded) return;

    setPrevia(false);
    if (status.playing) {
      player.pause();
    } else {
      if (
        status.duration > 0 &&
        status.currentTime >= status.duration - 0.1
      ) {
        await player.seekTo(0);
      }

      player.play();
    }
  }

  async function avancar() {
    if (!status.isLoaded) return;

    await player.seekTo(
      Math.min(status.currentTime + 10, status.duration)
    );
  }

  async function retroceder() {
    if (!status.isLoaded) return;

    await player.seekTo(
      Math.max(status.currentTime - 10, 0)
    );
  }

  function removerAudio() {
    player.pause();
    player.replace(null);

    setPrevia(false);
    setExportado(null);
    setAudio(null);
    setPosicao(0);
    setArrastando(false);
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
          scrollEnabled={!marcador}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.conteudo}
        >

          <View style={styles.card}>
            <Ionicons
              name="musical-notes-outline"
              size={48}
              color="#38BDF8"
            />

            <Text style={styles.texto}>
              Meus áudios
            </Text>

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

              <Text style={styles.textoBotao}>
                Selecionar áudio
              </Text>
            </Pressable>
          </View>

          {audio && (
            <View style={styles.cardAudio}>

              <View style={styles.cabecalhoAudio}>
                <Ionicons
                  name="musical-note"
                  size={32}
                  color="#38BDF8"
                />

                <View style={styles.dadosAudio}>
                  <Text
                    style={styles.nomeAudio}
                    numberOfLines={2}
                  >
                    {audio.name}
                  </Text>

                  <Text style={styles.descricao}>
                    {audio.size != null
                      ? `${(
                          audio.size / 1024 / 1024
                        ).toFixed(2)} MB`
                      : "Áudio selecionado"}
                  </Text>
                </View>

                <Pressable onPress={removerAudio} disabled={ocupado}>
                  <Ionicons
                    name="close-circle-outline"
                    size={26}
                    color="#F87171"
                  />
                </Pressable>
              </View>

              <View style={styles.player}>

                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={status.duration || 1}
                  value={
                    arrastando
                      ? posicao
                      : status.currentTime || 0
                  }
                  minimumTrackTintColor="#38BDF8"
                  maximumTrackTintColor="#475569"
                  thumbTintColor="#38BDF8"
                  disabled={!status.isLoaded}
                  onSlidingStart={(valor) => {
                    setPosicao(valor);
                    setArrastando(true);
                  }}
                  onValueChange={(valor) => {
                    setPosicao(valor);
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
                    {formatarTempo(
                      arrastando
                        ? posicao
                        : status.currentTime
                    )}
                  </Text>

                  <Text style={styles.tempo}>
                    {formatarTempo(status.duration)}
                  </Text>
                </View>

                <View style={styles.controles}>

                  <Pressable
                    style={styles.botaoControle}
                    onPress={retroceder}
                    disabled={!status.isLoaded}
                  >
                    <Ionicons
                      name="play-back-outline"
                      size={28}
                      color="#E2E8F0"
                    />

                    <Text style={styles.segundos}>
                      10s
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.botaoPlay}
                    onPress={alternarReproducao}
                    disabled={!status.isLoaded}
                  >
                    <Ionicons
                      name={
                        status.playing
                          ? "pause"
                          : "play"
                      }
                      size={32}
                      color="#FFFFFF"
                    />
                  </Pressable>

                  <Pressable
                    style={styles.botaoControle}
                    onPress={avancar}
                    disabled={!status.isLoaded}
                  >
                    <Ionicons
                      name="play-forward-outline"
                      size={28}
                      color="#E2E8F0"
                    />

                    <Text style={styles.segundos}>
                      10s
                    </Text>
                  </Pressable>

                </View>
              </View>
            </View>
          )}

          {audio && duracao > 0 && (
            <View style={styles.cardAudio}>
              <Text style={styles.texto}>Recortar audio</Text>

              {mensagem ? (
                <Text style={styles.descricao}>{mensagem}</Text>
              ) : null}

              <AudioWaveform
                ondas={ondas}
                duracao={duracao}
                inicio={inicio}
                fim={fim}
                posicao={status.currentTime || 0}
                onInicioChange={setInicio}
                onFimChange={setFim}
                onArrastando={setMarcador}
              />

              <Text style={styles.tempo}>
                Inicio: {inicio.toFixed(1)} s
              </Text>

              <Slider
                minimumValue={0}
                maximumValue={duracao}
                value={inicio}
                onValueChange={v =>
                  setInicio(Math.min(v, Math.max(0, fim - 0.1)))
                }
                minimumTrackTintColor="#38BDF8"
                thumbTintColor="#38BDF8"
              />

              <Text style={styles.tempo}>
                Fim: {fim.toFixed(1)} s
              </Text>

              <Slider
                minimumValue={0}
                maximumValue={duracao}
                value={fim}
                onValueChange={v =>
                  setFim(Math.max(v, Math.min(duracao, inicio + 0.1)))
                }
                minimumTrackTintColor="#38BDF8"
                thumbTintColor="#38BDF8"
              />

              <Text style={styles.tempo}>
                Duracao do recorte: {(fim - inicio).toFixed(1)} s
              </Text>

              <Text style={styles.tempo}>Fade In: {fadeIn} s</Text>

              <Slider
                minimumValue={0}
                maximumValue={10}
                step={1}
                value={fadeIn}
                onValueChange={setFadeIn}
                thumbTintColor="#38BDF8"
              />

              <Text style={styles.tempo}>Fade Out: {fadeOut} s</Text>

              <Slider
                minimumValue={0}
                maximumValue={10}
                step={1}
                value={fadeOut}
                onValueChange={setFadeOut}
                thumbTintColor="#38BDF8"
              />

              <Text style={styles.tempo}>
                Volume: {Math.round(volume * 100)}%
              </Text>

              <Slider
                minimumValue={0}
                maximumValue={1}
                step={0.05}
                value={volume}
                onValueChange={setVolume}
                thumbTintColor="#38BDF8"
              />

              <Pressable
                style={styles.botao}
                onPress={ouvirTrecho}
                disabled={ocupado}
              >
                <Text style={styles.textoBotao}>
                  {previa ? "Parar previa" : "Ouvir trecho"}
                </Text>
              </Pressable>

              <Pressable
                style={styles.botao}
                onPress={exportar}
                disabled={ocupado}
              >
                <Text style={styles.textoBotao}>
                  {ocupado ? "Processando..." : "Exportar WAV"}
                </Text>
              </Pressable>

              {exportado && (
                <Pressable
                  style={styles.botao}
                  onPress={() =>
                    Sharing.shareAsync(exportado, { mimeType: "audio/wav" })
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
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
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
    paddingBottom: 65,
  },

  titulo: {
    width: "80%",
    height: 60,
  },

  conteudo: {
    gap: 12,
    paddingBottom: 100,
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
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    gap: 10,
    marginTop: 8,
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
    padding: 15,
    gap: 15,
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
    gap: 5,
  },

  slider: {
    width: "100%",
    height: 35,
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
    marginTop: 12,
    marginBottom: 5,
  },

  botaoControle: {
    width: 50,
    height: 55,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },

  botaoPlay: {
    width: 65,
    height: 65,
    borderRadius: 33,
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