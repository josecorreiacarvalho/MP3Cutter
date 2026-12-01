import AlertaPersonalizado, { type DadosAlerta } from "../components/AlertaPersonalizado";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useState } from "react";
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
import AudioEngine from "../modules/audio-engine";
import { obterPasta, salvarRecorte } from "../armazenamento";
import { selecionarArquivo } from "../modules/audio-engine/seletor";

export default function ConverterScreen() {
  const router = useRouter();
  const [alerta, setAlerta] = useState<DadosAlerta | null>(null);

  const [video, setVideo] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const [nome, setNome] = useState("");
  const [qualidade, setQualidade] = useState(128);
  const [ocupado, setOcupado] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);

  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  function limparResultado() {
    player.pause();
    setResultado(null);
  }

  async function selecionar() {
    try {
      const r = await selecionarArquivo({
        type: "video/*",
        multiple: false,
        copyToCacheDirectory: true,
      });

      if (r.canceled) return;

      limparResultado();

      const arquivo = r.assets[0];

      setVideo(arquivo);
      setNome(arquivo.name.replace(/\.[^.]+$/, ""));
    } catch (e) {
      setAlerta({
        titulo: "Erro",
        mensagem: String(e),
        tipo: "erro",
      });
    }
  }

  async function processar() {
    if (ocupado || !video) return;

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
      const uri = await AudioEngine.converterVideoMp3(
        video.uri,
        qualidade
      );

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
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(resultado, {
          mimeType: "audio/mpeg",
        });
      } else {
        setAlerta({
          titulo: "Compartilhamento indisponível",
          mensagem: "Não foi possível compartilhar neste aparelho.",
          tipo: "atencao",
        });
      }
    } catch (e) {
      setAlerta({
        titulo: "Erro",
        mensagem: String(e),
        tipo: "erro",
      });
    }
  }

  async function reproduzir() {
    try {
      if (status.playing) {
        player.pause();
        return;
      }

      if (
        status.didJustFinish ||
        (status.duration > 0 &&
          status.currentTime >= status.duration)
      ) {
        await player.seekTo(0);
      }

      player.play();
    } catch (e) {
      setAlerta({
        titulo: "Erro ao reproduzir",
        mensagem: String(e),
        tipo: "erro",
      });
    }
  }

  return (
    <ImageBackground
      source={require("../assets/images/mp3-fundo.png")}
      style={styles.fundo}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.cabecalho}>
          <Pressable
            style={styles.voltar}
            disabled={ocupado}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={25}
              color="#38BDF8"
            />
          </Pressable>

          <Text style={styles.titulo}>
            Converter áudio
          </Text>

          <View style={styles.espacoCabecalho} />
        </View>

        <ScrollView
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Selecionar vídeo */}
          <View style={styles.card}>
            <Text style={styles.sub}>
              Vídeo selecionado
            </Text>

            <Pressable
              disabled={ocupado}
              style={styles.botao}
              onPress={selecionar}
            >
              <Ionicons
                name="folder-open-outline"
                size={22}
                color="#FFFFFF"
              />

              <Text style={styles.botaoTexto}>
                Selecionar vídeo
              </Text>
            </Pressable>

            {video ? (
              <View style={styles.linha}>
                <Text
                  style={[styles.texto, { flex: 1 }]}
                  numberOfLines={2}
                >
                  {video.name}
                </Text>
              </View>
            ) : (
              <Text style={styles.texto}>
                Nenhum arquivo selecionado.
              </Text>
            )}
          </View>

          {/* Configurações da conversão */}
          <View style={styles.card}>
            <Text style={styles.sub}>
              Qualidade MP3
            </Text>

            <View style={styles.linha}>
              {[128, 192, 256, 320].map((q) => (
                <Pressable
                  key={q}
                  disabled={ocupado}
                  style={[
                    styles.opcao,
                    qualidade === q && styles.ativa,
                  ]}
                  onPress={() => {
                    limparResultado();
                    setQualidade(q);
                  }}
                >
                  <Text style={styles.texto}>
                    {q}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.texto}>
              kbps
            </Text>

            <Text style={styles.sub}>
              Nome do arquivo
            </Text>

            <TextInput
              editable={!ocupado}
              value={nome}
              onChangeText={setNome}
              placeholder="Nome do MP3"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />

            <Pressable
              disabled={ocupado || !video}
              style={[
                styles.botao,
                (ocupado || !video) &&
                  styles.desabilitado,
              ]}
              onPress={processar}
            >
              {ocupado ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Ionicons
                  name="swap-horizontal-outline"
                  size={22}
                  color="#FFFFFF"
                />
              )}

              <Text style={styles.botaoTexto}>
                {ocupado
                  ? "Aguarde..."
                  : "Converter para MP3"}
              </Text>
            </Pressable>
          </View>

          {/* Resultado da conversão */}
          {resultado && (
            <View style={styles.card}>
              <Text style={styles.sub}>
                MP3 pronto
              </Text>

              <Pressable
                disabled={ocupado}
                style={styles.botao}
                onPress={reproduzir}
              >
                <Ionicons
                  name={status.playing ? "pause" : "play"}
                  size={22}
                  color="#FFFFFF"
                />

                <Text style={styles.botaoTexto}>
                  {status.playing
                    ? "Pausar"
                    : "Ouvir áudio"}
                </Text>
              </Pressable>

              <Pressable
                disabled={ocupado}
                style={styles.botao}
                onPress={salvar}
              >
                <Ionicons
                  name="save-outline"
                  size={22}
                  color="#FFFFFF"
                />

                <Text style={styles.botaoTexto}>
                  Salvar MP3
                </Text>
              </Pressable>

              <Pressable
                disabled={ocupado}
                style={styles.botao}
                onPress={compartilhar}
              >
                <Ionicons
                  name="share-social-outline"
                  size={22}
                  color="#FFFFFF"
                />

                <Text style={styles.botaoTexto}>
                  Compartilhar
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
        <AlertaPersonalizado
          alerta={alerta}
          onFechar={() => setAlerta(null)}
        />
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fundo: {
    flex: 1,
    backgroundColor: "#07111F",
  },

  container: {
    flex: 1,
    paddingHorizontal: 12,
  },

  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 35,
    paddingBottom: 35,
  },

  voltar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
  },

  espacoCabecalho: {
    width: 42,
  },

  titulo: {
    flex: 1,
    textAlign: "center",
    fontFamily: "Poppins_700Bold",
    fontSize: 23,
    color: "#0C304A",
    textShadowColor: "rgba(255, 255, 255, 0.35)",
    textShadowOffset: {
      width: 0,
      height: 1,
    },
    textShadowRadius: 3,
  },

  conteudo: {
    gap: 12,
    paddingBottom: 30,
  },

  card: {
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    padding: 15,
    gap: 12,
  },

  sub: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#E2E8F0",
  },

  texto: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#CBD5E1",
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
    backgroundColor: "#0369A1",
    borderRadius: 13,
    paddingVertical: 12,
    gap: 8,
  },

  botaoTexto: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: "#FFFFFF",
  },

  opcao: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },

  ativa: {
    backgroundColor: "#0369A1",
    borderColor: "#38BDF8",
  },

  input: {
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    padding: 12,
    color: "#E2E8F0",
    fontFamily: "Poppins_400Regular",
  },

  desabilitado: {
    opacity: 0.5,
  },
});
