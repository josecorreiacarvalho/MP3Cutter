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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useTema, type CoresTema } from "../../tema";
import { obterPasta, salvarRecorte } from "../../armazenamento";
import { selecionarArquivo } from "../../modules/audio-engine/seletor";

export default function AudiosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { cores, imagemFundo } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);
  const { arquivo: arquivoRecebido, selecao } = useLocalSearchParams<{
    arquivo?: string;
    selecao?: string;
  }>();
  const ultimaSelecao = useRef<string | null>(null);
  const [audio, setAudio] = useState<DocumentPicker.DocumentPickerAsset | null>(
    null,
  );

  const player = useAudioPlayer(null, { updateInterval: 100 });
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
  const [editandoNome, setEditandoNome] = useState(false);
  const [rascunhoNome, setRascunhoNome] = useState("");
  const [alturaTeclado, setAlturaTeclado] = useState(0);
  const campoRenomear =
    useRef<import("react").ComponentRef<typeof TextInput>>(null);
  const [alturaModal, setAlturaModal] = useState(0);
  const alturaModalSemTeclado = useRef(0);
  const espacoTeclado = Math.max(
    0,
    alturaTeclado - Math.max(0, alturaModalSemTeclado.current - alturaModal),
  );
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
    let concluido = false;
    setOndas([]);

    if (!audio || !AudioEngine) {
      setMensagem(audio ? "Ondas reais disponíveis no APK." : "");
      return;
    }

    setMensagem("Analisando áudio...");

    // A assinatura opcional mantém a tela compatível com builds anteriores.
    const emissor = AudioEngine as typeof AudioEngine & {
      addListener?: (
        evento: "onWaveformProgress",
        callback: (dados: { uri: string; ondas: number[] }) => void,
      ) => { remove: () => void };
    };
    const inscricao = emissor.addListener?.("onWaveformProgress", (dados) => {
      if (
        ativo &&
        !concluido &&
        dados.uri === audio.uri &&
        Array.isArray(dados.ondas)
      ) {
        setOndas(dados.ondas);
      }
    });

    AudioEngine.extrairOndas(audio.uri, 100)
      .then((v) => {
        if (ativo) {
          concluido = true;
          setOndas(v);
          setMensagem("");
        }
      })
      .catch(() => {
        if (ativo) {
          concluido = true;
          setMensagem("Erro ao extrair ondas.");
        }
      });

    return () => {
      ativo = false;
      inscricao?.remove();
    };
  }, [audio]);

  useEffect(() => {
    if (!editandoNome) {
      setAlturaTeclado(0);
      return;
    }

    const mostrar = Keyboard.addListener("keyboardDidShow", (evento) => {
      setAlturaTeclado(evento.endCoordinates.height);
    });
    const ocultar = Keyboard.addListener("keyboardDidHide", () => {
      setAlturaTeclado(0);
    });

    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, [editandoNome]);

  function fecharNome() {
    Keyboard.dismiss();
    setEditandoNome(false);
  }

  function confirmarNome() {
    const nome = rascunhoNome.trim();
    if (!nome) return;
    setNomeArquivo(nome);
    fecharNome();
  }

  useEffect(() => {
    if (iniciando.current) return;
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
    return `${String(Math.floor(decimos / 600)).padStart(2, "0")}:${String(
      Math.floor(decimos / 10) % 60,
    ).padStart(2, "0")}.${decimos % 10}`;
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
      source={imagemFundo}
      style={styles.background}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <View style={styles.tituloContainer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar para Início"
            disabled={ocupado}
            onPress={() => {
              player.pause();
              setPrevia(false);
              router.navigate("/");
            }}
            style={({ pressed }) => [
              styles.botaoVoltar,
              (pressed || ocupado) && { opacity: 0.6 },
            ]}
          >
            <Ionicons name="arrow-back" size={23} color={cores.destaque} />
          </Pressable>
          <View style={styles.areaTitulo}>
            <Text style={styles.titulo}>Áudios</Text>
          </View>
        </View>

        <ScrollView
          style={styles.rolagem}
          scrollEnabled={!marcador}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.conteudo,
            { paddingBottom: insets.bottom + 78 },
          ]}
        >
          {!audio && (
            <View style={styles.card}>
              <Ionicons
                name="musical-notes-outline"
                size={48}
                color={cores.destaque}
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
                  color={cores.sobreBotao}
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
                    color={cores.destaque}
                  />
                  <Text style={styles.tempo}>Trocar</Text>
                </Pressable>
                <Pressable onPress={removerAudio} disabled={ocupado}>
                  <Ionicons
                    name="close-circle-outline"
                    size={25}
                    color={cores.erro}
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
                  name={previa ? "pause" : "play"}
                  size={22}
                  color={cores.sobreBotao}
                />
                <Text style={styles.textoBotao}>
                  {previa ? "Parar prévia" : "Ouvir trecho"}
                </Text>
                <Text style={[styles.tempo, { color: cores.sobreBotao }]}>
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
                  thumbTintColor={cores.destaque}
                  minimumTrackTintColor={cores.destaque}
                  maximumTrackTintColor={cores.borda}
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
                  thumbTintColor={cores.destaque}
                  minimumTrackTintColor={cores.destaque}
                  maximumTrackTintColor={cores.borda}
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
                  thumbTintColor={cores.destaque}
                  minimumTrackTintColor={cores.destaque}
                  maximumTrackTintColor={cores.borda}
                />
              </View>
            </View>
          )}
          {audio && duracao > 0 && (
            <View style={styles.cardAudio}>
              <Text style={styles.texto}>Salvar recorte</Text>
              <Text style={styles.tempo}>Nome do arquivo</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Editar nome do arquivo"
                disabled={ocupado}
                onPress={() => {
                  setRascunhoNome(nomeArquivo);
                  alturaModalSemTeclado.current = 0;
                  setAlturaModal(0);
                  setEditandoNome(true);
                }}
                style={[styles.campoNome, styles.campoNomeBotao]}
              >
                <Text numberOfLines={1} style={styles.nomeEditavel}>
                  {nomeArquivo || "Nome do arquivo"}
                </Text>
                <Ionicons
                  name="pencil-outline"
                  size={18}
                  color={cores.destaque}
                />
              </Pressable>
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
                    <Text
                      style={[
                        styles.textoOpcao,
                        formato === item && { color: cores.sobreBotao },
                      ]}
                    >
                      {item.toUpperCase()}
                    </Text>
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
                        <Text
                          style={[
                            styles.textoOpcao,
                            qualidade === item && { color: cores.sobreBotao },
                          ]}
                        >
                          {item}
                        </Text>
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
        <Modal
          visible={editandoNome}
          transparent
          animationType="fade"
          onRequestClose={fecharNome}
          onShow={() => campoRenomear.current?.focus()}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={styles.nomeFundo}
            onLayout={(evento) => {
              const altura = evento.nativeEvent.layout.height;
              alturaModalSemTeclado.current = Math.max(
                alturaModalSemTeclado.current,
                altura,
              );
              setAlturaModal(altura);
            }}
          >
            <View
              style={[
                styles.nomeCentro,
                Platform.OS === "android" && { paddingBottom: espacoTeclado },
              ]}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                bounces={false}
                style={styles.nomeRolagem}
                contentContainerStyle={styles.nomeConteudo}
              >
                <View style={styles.nomeModal}>
                  <Text style={styles.texto}>Nome do arquivo</Text>
                  <TextInput
                    ref={campoRenomear}
                    style={styles.campoNome}
                    value={rascunhoNome}
                    onChangeText={setRascunhoNome}
                    placeholder="Nome do arquivo"
                    placeholderTextColor={cores.textoSecundario}
                    returnKeyType="done"
                    onSubmitEditing={confirmarNome}
                    selectTextOnFocus
                  />
                  <View style={styles.opcoes}>
                    <Pressable style={styles.opcao} onPress={fecharNome}>
                      <Text style={styles.textoOpcao}>Cancelar</Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.opcao,
                        styles.opcaoAtiva,
                        !rascunhoNome.trim() && { opacity: 0.5 },
                      ]}
                      disabled={!rascunhoNome.trim()}
                      onPress={confirmarNome}
                    >
                      <Text style={styles.textoBotao}>Confirmar</Text>
                    </Pressable>
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
        <AlertaPersonalizado alerta={alerta} onFechar={() => setAlerta(null)} />
      </SafeAreaView>
    </ImageBackground>
  );
}

const criarEstilos = (cores: CoresTema) =>
  StyleSheet.create({
    textoOpcao: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 14,
      color: cores.texto,
    },

    linhaEfeito: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 34,
    },

    rotuloEfeito: {
      width: 105,
      fontFamily: "Poppins_500Medium",
      fontSize: 11,
      color: cores.textoSecundario,
    },

    sliderEfeito: {
      flex: 1,
      height: 34,
    },

    ferramentas: {
      flexDirection: "row",
      gap: 8,
    },

    ferramenta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingHorizontal: 12,
      minHeight: 34,
      borderRadius: 12,
      backgroundColor: cores.campo,
    },

    intervalo: {
      alignSelf: "flex-start",
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 12,
      backgroundColor: cores.campo,
    },

    playRecorte: {
      minHeight: 40,
      borderRadius: 12,
      backgroundColor: cores.botao,
      flexDirection: "row",
      gap: 8,
      alignItems: "center",
      justifyContent: "center",
    },

    campoNome: {
      backgroundColor: cores.campo,
      borderWidth: 1,
      borderColor: cores.borda,
      borderRadius: 12,
      padding: 8,
      color: cores.texto,
      fontFamily: "Poppins_400Regular",
      fontSize: 13,
    },

    campoNomeBotao: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      minHeight: 40,
    },

    nomeEditavel: {
      flex: 1,
      color: cores.texto,
      fontFamily: "Poppins_400Regular",
      fontSize: 13,
    },

    nomeFundo: {
      flex: 1,
      backgroundColor: cores.overlay,
    },

    nomeCentro: {
      flex: 1,
      justifyContent: "center",
      paddingHorizontal: 24,
    },

    nomeRolagem: {
      flexGrow: 0,
    },

    nomeConteudo: {
      paddingVertical: 16,
      alignItems: "center",
    },

    nomeModal: {
      width: "100%",
      maxWidth: 420,
      gap: 16,
      padding: 18,
      borderRadius: 20,
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.borda,
    },

    opcoes: {
      flexDirection: "row",
      gap: 8,
    },

    opcao: {
      flex: 1,
      backgroundColor: cores.campo,
      borderWidth: 1,
      borderColor: cores.borda,
      borderRadius: 12,
      paddingVertical: 8,
      alignItems: "center",
    },

    opcaoAtiva: {
      backgroundColor: cores.botao,
      borderColor: cores.destaque,
    },

    background: {
      flex: 1,
      backgroundColor: cores.fundo,
    },

    container: {
      flex: 1,
      paddingHorizontal: 12,
      backgroundColor: "transparent",
    },

    tituloContainer: {
      alignItems: "center",
      paddingTop: 23,
      paddingBottom: 7,
    },

    botaoVoltar: {
      position: "absolute",
      top: 28,
      left: 0,
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: cores.iconeFundo,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1,
    },

    areaTitulo: {
      width: "70%",
      height: 52,
      justifyContent: "center",
      alignItems: "center",
    },

    titulo: {
      fontFamily: "Poppins_700Bold",
      fontSize: 24,
      color: cores.texto,
      textAlign: "center",
    },

    rolagem: {
      flex: 1,
    },

    conteudo: {
      gap: 8,
      paddingBottom: 0,
    },

    card: {
      backgroundColor: cores.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: cores.borda,
      padding: 20,
      alignItems: "center",
      gap: 10,
    },

    texto: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 18,
      color: cores.texto,
    },

    descricao: {
      fontFamily: "Poppins_400Regular",
      fontSize: 13,
      color: cores.textoSecundario,
      textAlign: "center",
    },

    botao: {
      backgroundColor: cores.botao,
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
      color: cores.sobreBotao,
    },

    cardAudio: {
      backgroundColor: cores.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: cores.borda,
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
      color: cores.texto,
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
      color: cores.textoSecundario,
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
      backgroundColor: cores.botao,
      borderWidth: 1,
      borderColor: cores.destaque,
      alignItems: "center",
      justifyContent: "center",
    },

    segundos: {
      fontFamily: "Poppins_500Medium",
      fontSize: 10,
      color: cores.textoSecundario,
    },
  });
