import AlertaPersonalizado, { type DadosAlerta } from "../components/AlertaPersonalizado";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTema, type CoresTema } from "../tema";
import AudioEngine from "../modules/audio-engine";
import { obterPasta, salvarRecorte } from "../armazenamento";
import { selecionarArquivo } from "../modules/audio-engine/seletor";

export default function Tela() {
  const router = useRouter();
  const { cores, imagemFundo } = useTema();
  const s = useMemo(() => criarEstilos(cores), [cores]);
  const [alerta, setAlerta] = useState<DadosAlerta | null>(null);
  const unir = true;
  const [arquivos, setArquivos] = useState<
    DocumentPicker.DocumentPickerAsset[]
  >([]);
  const [nome, setNome] = useState("");
  const [qualidade, setQualidade] = useState(128);
  const [ocupado, setOcupado] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const titulo = unir ? "Unir áudios" : "Converter áudio";
  function limparResultado() {
    player.pause();
    setResultado(null);
  }
  async function selecionar() {
    try {
      const r = await selecionarArquivo({
        type: unir ? "audio/*" : "video/*",
        multiple: unir,
        copyToCacheDirectory: true,
      });
      if (r.canceled) return;
      limparResultado();
      setArquivos((a) => (unir ? [...a, ...r.assets] : r.assets));
      if (!unir) setNome(r.assets[0].name.replace(/\.[^.]+$/, ""));
      else if (!nome) setNome("Audios-unidos");
    } catch (e) {
      setAlerta({
        titulo: "Erro",
        mensagem: String(e),
        tipo: "erro",
      });
    }
  }
  function mover(i: number, passo: number) {
    const j = i + passo;
    if (j < 0 || j >= arquivos.length) return;
    limparResultado();
    setArquivos((a) => {
      const b = [...a];
      [b[i], b[j]] = [b[j], b[i]];
      return b;
    });
  }
  async function processar() {
    if (ocupado || arquivos.length < (unir ? 2 : 1)) return;
    if (!AudioEngine) {
      setAlerta({
        titulo: "Módulo indisponível",
        mensagem: "Use o APK instalado para processar áudio.",
        tipo: "atencao",
      });
      return;
    }
    limparResultado();
    setOcupado(true);
    try {
      const uri = unir
        ? await AudioEngine.unirAudios(
            arquivos.map((a) => a.uri),
            qualidade,
          )
        : await AudioEngine.converterVideoMp3(arquivos[0].uri, qualidade);
      player.replace({ uri });
      setResultado(uri);
    } catch (e) {
      setAlerta({
        titulo: "Erro ao processar",
        mensagem: String(e),
        tipo: "erro",
      });
    } finally {
      setOcupado(false);
    }
  }
  async function salvar() {
    if (!resultado || ocupado) return;
    const n = nome.trim().replace(/\.mp3$/i, "");
    if (!n || /[\\/:*?"<>|]/.test(n)) {
      setAlerta({
        titulo: "Nome inválido",
        mensagem: "Informe um nome válido para o MP3.",
        tipo: "atencao",
      });
      return;
    }
    setOcupado(true);
    try {
      if (!(await obterPasta())) {
        setAlerta({
          titulo: "Pasta não configurada",
          mensagem: "Escolha a pasta de armazenamento em Ajustes.",
          tipo: "atencao",
        });
        return;
      }
      await salvarRecorte(resultado, n, "mp3");
      setAlerta({
        titulo: "Concluído",
        mensagem: "Áudio salvo com sucesso.",
        tipo: "sucesso",
      });
    } catch (e) {
      setAlerta({
        titulo: "Erro ao salvar",
        mensagem: String(e),
        tipo: "erro",
      });
    } finally {
      setOcupado(false);
    }
  }
  async function compartilhar() {
    if (!resultado) return;
    try {
      if (await Sharing.isAvailableAsync())
        await Sharing.shareAsync(resultado, { mimeType: "audio/mpeg" });
      else setAlerta({
        titulo: "Compartilhamento indisponível",
        mensagem: "O compartilhamento não está disponível neste aparelho.",
        tipo: "atencao",
      });
    } catch (e) {
      setAlerta({
        titulo: "Erro",
        mensagem: String(e),
        tipo: "erro",
      });
    }
  }
  return (
    <ImageBackground
      source={imagemFundo}
      style={s.fundo}
      resizeMode="cover"
    >
      <SafeAreaView style={s.container}>
        <View style={s.cabecalho}>
          <Pressable
            style={s.voltar}
            disabled={ocupado}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={25}
              color={cores.destaque}
            />
          </Pressable>
          <Text style={s.titulo}>{titulo}</Text>
          <View style={{ width: 42 }} />
        </View>
        <ScrollView
          contentContainerStyle={s.conteudo}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.card}>
            <Text style={s.sub}>
              {unir ? "Áudios selecionados" : "Vídeo selecionado"}
            </Text>
            <Pressable disabled={ocupado} style={s.botao} onPress={selecionar}>
              <Ionicons
                name="folder-open-outline"
                size={22}
                color={cores.sobreBotao}
              />
              <Text style={s.botaoTexto}>
                {unir ? "Adicionar áudios" : "Selecionar vídeo"}
              </Text>
            </Pressable>
            {arquivos.map((a, i) => (
              <View key={`${a.uri}-${i}`} style={s.linha}>
                <Text style={[s.texto, { flex: 1 }]} numberOfLines={2}>
                  {unir ? `${i + 1}. ` : ""}
                  {a.name}
                </Text>
                {unir && (
                  <>
                    <Pressable
                      disabled={ocupado || i === 0}
                      onPress={() => mover(i, -1)}
                    >
                      <Ionicons
                        name="arrow-up"
                        size={23}
                        color={i === 0 ? cores.textoSecundario : cores.destaque}
                      />
                    </Pressable>
                    <Pressable
                      disabled={ocupado || i === arquivos.length - 1}
                      onPress={() => mover(i, 1)}
                    >
                      <Ionicons
                        name="arrow-down"
                        size={23}
                        color={
                          i === arquivos.length - 1
                            ? cores.textoSecundario
                            : cores.destaque
                        }
                      />
                    </Pressable>
                    <Pressable
                      disabled={ocupado}
                      onPress={() => {
                        limparResultado();
                        setArquivos((a) => a.filter((_, j) => j !== i));
                      }}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={23}
                        color={cores.erro}
                      />
                    </Pressable>
                  </>
                )}
              </View>
            ))}
            {!arquivos.length && (
              <Text style={s.texto}>Nenhum arquivo selecionado.</Text>
            )}
          </View>
          <View style={s.card}>
            <Text style={s.sub}>Qualidade MP3</Text>
            <View style={s.linha}>
              {[128, 192, 256, 320].map((q) => (
                <Pressable
                  key={q}
                  disabled={ocupado}
                  style={[s.opcao, qualidade === q && s.ativa]}
                  onPress={() => {
                    limparResultado();
                    setQualidade(q);
                  }}
                >
                  <Text
                    style={[
                      s.texto,
                      qualidade === q && { color: cores.sobreBotao },
                    ]}
                  >{q}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={s.texto}>kbps</Text>
            <Text style={s.sub}>Nome do arquivo</Text>
            <TextInput
              editable={!ocupado}
              value={nome}
              onChangeText={setNome}
              placeholder="Nome do MP3"
              placeholderTextColor={cores.textoSecundario}
              selectionColor={cores.destaque}
              style={s.input}
            />
            <Pressable
              disabled={ocupado || arquivos.length < (unir ? 2 : 1)}
              style={[
                s.botao,
                (ocupado || arquivos.length < (unir ? 2 : 1)) && {
                  opacity: 0.5,
                },
              ]}
              onPress={processar}
            >
              {ocupado ? (
                <ActivityIndicator color={cores.sobreBotao} />
              ) : (
                <Ionicons
                  name={unir ? "git-merge-outline" : "swap-horizontal-outline"}
                  size={22}
                  color={cores.sobreBotao}
                />
              )}
              <Text style={s.botaoTexto}>
                {ocupado
                  ? "Aguarde..."
                  : unir
                    ? "Unir áudios"
                    : "Converter para MP3"}
              </Text>
            </Pressable>
          </View>
          {resultado && (
            <View style={s.card}>
              <Text style={s.sub}>MP3 pronto</Text>
              <Pressable
                disabled={ocupado}
                style={s.botao}
                onPress={() => {
                  if (status.playing) player.pause();
                  else {
                    if (
                      status.didJustFinish ||
                      (status.duration > 0 &&
                        status.currentTime >= status.duration)
                    )
                      void player.seekTo(0).then(() => player.play());
                    else player.play();
                  }
                }}
              >
                <Ionicons
                  name={status.playing ? "pause" : "play"}
                  size={22}
                  color={cores.sobreBotao}
                />
                <Text style={s.botaoTexto}>
                  {status.playing ? "Pausar" : "Ouvir áudio"}
                </Text>
              </Pressable>
              <Pressable disabled={ocupado} style={s.botao} onPress={salvar}>
                <Ionicons
                  name="save-outline"
                  size={22}
                  color={cores.sobreBotao}
                />
                <Text style={s.botaoTexto}>Salvar MP3</Text>
              </Pressable>
              <Pressable
                disabled={ocupado}
                style={s.botao}
                onPress={compartilhar}
              >
                <Ionicons
                  name="share-social-outline"
                  size={22}
                  color={cores.sobreBotao}
                />
                <Text style={s.botaoTexto}>Compartilhar</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
        <AlertaPersonalizado alerta={alerta} onFechar={() => setAlerta(null)} />
      </SafeAreaView>
    </ImageBackground>
  );
}
const criarEstilos = (cores: CoresTema) => StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: cores.fundo,
  },

  container: {
    flex: 1,
    paddingHorizontal: 12,
  },

  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 23,
    paddingBottom: 23,
  },

  titulo: {
    flex: 1,
    textAlign: "center",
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
    gap: 12,
    paddingBottom: 30,
  },

  card: {
    backgroundColor: cores.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: cores.borda,
    padding: 15,
    gap: 12,
  },

  sub: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: cores.texto,
  },

  texto: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: cores.textoSecundario,
  },

  linha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  botao: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cores.botao,
    borderRadius: 13,
    paddingVertical: 12,
    gap: 8,
  },

  botaoTexto: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: cores.sobreBotao,
  },

  opcao: {
    backgroundColor: cores.campo,
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: cores.borda,
  },

  ativa: {
    backgroundColor: cores.botao,
    borderColor: cores.destaque,
  },

  input: {
    backgroundColor: cores.campo,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 12,
    padding: 12,
    color: cores.texto,
    fontFamily: "Poppins_400Regular",
  },
});
