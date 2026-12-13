import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const base = new URL(".", import.meta.url).pathname;
const ffmpeg = "/tmp/marketing-hiplan-video-deps/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1";
const font = "/System/Library/Fonts/Supplemental/Arial.ttf";
const bold = "/System/Library/Fonts/Supplemental/Arial Bold.ttf";
if (!existsSync(ffmpeg)) throw new Error("Instale imageio-ffmpeg para renderizar o vídeo.");

const scenes = [
  {
    title: "HIPLAN: DO CADASTRO AO PLANO",
    lines: ["Benchmark das oito capturas enviadas", "Perguntas, etapas e saída do fluxo", "Análise visual, não gravação de uso"],
    voice: "Este vídeo percorre as oito capturas do HIPLAN enviadas por você. É uma análise do fluxo visível, não uma gravação de navegação.",
    seconds: 10,
  },
  {
    image: "01.png", title: "01  DADOS BÁSICOS", lines: ["Nome da empresa: obrigatório", "Nicho e subnicho", "Website e Instagram", "Exemplo preenchido: Checa / Tecnologia / SaaS"],
    voice: "O primeiro passo pede nome da empresa, nicho, subnicho, website e Instagram. Apenas o nome aparece marcado como obrigatório.", seconds: 10,
  },
  {
    image: "02.png", title: "02  POSICIONAMENTO", lines: ["Como a marca se diferencia?", "Quem é o público-alvo?", "Perfil demográfico e psicográfico", "Respostas em texto livre"],
    voice: "No segundo passo, a pessoa descreve o posicionamento da marca e o público alvo, incluindo o perfil demográfico e psicográfico.", seconds: 10,
  },
  {
    image: "03.png", title: "02  TOM DE VOZ", lines: ["Selecionar até dois tons", "Formal, informal, técnico, casual", "Inspirador, educativo, humorístico", "ou corporativo"],
    voice: "Ainda no segundo passo, escolhe até dois tons de voz. As opções incluem formal, informal, técnico, casual, inspirador, educativo, humorístico e corporativo.", seconds: 12,
  },
  {
    image: "04.png", title: "03  OFERTA", lines: ["Produtos e serviços", "Proposta de valor", "Por que o cliente escolheria a empresa?", "Campo livre para detalhar cada resposta"],
    voice: "O terceiro passo entra na oferta: produtos e serviços, proposta de valor e razões para o cliente escolher aquela empresa.", seconds: 10,
  },
  {
    image: "05.png", title: "03  ARGUMENTOS E PILARES", lines: ["Argumentos de venda", "Objeções comuns dos compradores", "Pilares de conteúdo em palavras-chave", "A operação editorial nasce desse briefing"],
    voice: "Na continuação aparecem argumentos de venda, objeções frequentes e pilares de conteúdo. É a ponte entre entender o negócio e planejar a pauta.", seconds: 11,
  },
  {
    image: "06.png", title: "04  IDENTIDADE VISUAL", lines: ["Logo opcional: PNG, JPG ou SVG", "Limite exibido: 2 MB", "Cor principal: paleta ou código HEX", "Exemplo selecionado: #E8621A"],
    voice: "O quarto passo fecha o perfil com logo opcional e cor principal. A imagem informa até dois megabytes e mostra uma cor laranja selecionada.", seconds: 10,
  },
  {
    image: "07.png", layout: "wide", title: "DEPOIS DE CRIAR", lines: ["Painel, calendário e estratégia ainda não definida", "Indicadores em zero; opção de planejar com IA"],
    voice: "Após criar o cliente, surge o painel com calendário, indicadores ainda zerados, insights e ações para definir ou planejar a estratégia com inteligência artificial.", seconds: 12,
  },
  {
    image: "08.png", layout: "medium", title: "ESTRATÉGIA DO MÊS", lines: ["Setembro de 2026: 0 de 7 itens", "Objetivo e foco principal", "Volume de conteúdo e ações planejadas", "Gerar com IA a partir do perfil"],
    voice: "A estratégia mensal mostra zero de sete itens preenchidos. Nas imagens vemos objetivo, foco, volume e o início das ações. A geração com IA não foi testada.", seconds: 12,
  },
  {
    title: "O QUE APRENDEMOS", lines: ["Briefing estruturado → perfil da marca", "Perfil → estratégia do mês", "Estratégia → calendário e aprovação", "Nossa hipótese: aceitar conversa livre antes dos campos"],
    voice: "A lógica observada é briefing, perfil, estratégia e calendário. Nossa hipótese para o MVP é reduzir o formulário inicial com transcrição livre e revisão humana.", seconds: 12,
  },
];

function run(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`${cmd} falhou: ${result.status}`);
}

function escapeText(value) {
  return value.replaceAll("\\", "\\\\").replaceAll(":", "\\:").replaceAll("'", "\\'").replaceAll("%", "\\%").replaceAll(",", "\\,");
}

function draw(text, x, y, size, color, typeface = font) {
  return `drawtext=fontfile='${typeface}':text='${escapeText(text)}':x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}`;
}

function filters(scene, index) {
  const mode = scene.layout ?? (scene.image ? "portrait" : "title");
  const commands = [];
  if (scene.image) {
    const width = mode === "wide" ? 1120 : mode === "medium" ? 760 : 460;
    const height = mode === "wide" ? 535 : mode === "medium" ? 650 : 660;
    const x = mode === "wide" ? "(1280-overlay_w)/2" : mode === "medium" ? "490+(760-overlay_w)/2" : "785+(460-overlay_w)/2";
    const y = mode === "wide" ? "152" : "(720-overlay_h)/2";
    commands.push(`[0:v]scale=${width}:${height}:force_original_aspect_ratio=decrease[shot]`);
    commands.push(`[1:v][shot]overlay=${x}:${y}[stage]`);
  } else {
    commands.push("[0:v]null[stage]");
  }
  const textX = mode === "title" ? 75 : mode === "wide" ? 65 : 55;
  const titleY = mode === "title" ? 170 : mode === "wide" ? 36 : 62;
  const lineY = mode === "title" ? 294 : mode === "wide" ? 93 : 164;
  const step = mode === "wide" ? 31 : mode === "title" ? 62 : 51;
  const textSize = mode === "wide" ? 22 : mode === "medium" ? 22 : mode === "title" ? 30 : 27;
  const chain = [
    "drawbox=x=0:y=0:w=9:h=720:color=0xF26A21:t=fill",
    draw(`CENA ${String(index).padStart(2, "0")} / 10`, textX, titleY - 42, 18, "0xF39453"),
    draw(scene.title, textX, titleY, mode === "title" ? 43 : 36, "0xFFFFFF", bold),
    ...scene.lines.map((line, i) => draw(line, textX, lineY + i * step, textSize, i === scene.lines.length - 1 && mode === "title" ? "0xF39453" : "0xDED6CF")),
    draw("HIPLAN  •  análise das capturas fornecidas", 55, 682, 16, "0xA89B92"),
    "format=yuv420p[v]",
  ];
  commands.push(`[stage]${chain.join(",")}`);
  return commands.join(";");
}

mkdirSync(join(base, "audio"), { recursive: true });
mkdirSync(join(base, "segments"), { recursive: true });
const segments = [];
for (const [index, scene] of scenes.entries()) {
  const number = String(index).padStart(2, "0");
  const audio = join(base, "audio", `${number}.aiff`);
  const segment = join(base, "segments", `${number}.mp4`);
  run("say", ["-v", "Luciana", "-r", "185", "-o", audio, scene.voice]);
  const visual = scene.image
    ? ["-loop", "1", "-framerate", "24", "-i", join(base, "capturas", scene.image), "-f", "lavfi", "-i", "color=c=0x171310:s=1280x720:r=24"]
    : ["-f", "lavfi", "-i", "color=c=0x171310:s=1280x720:r=24"];
  run(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...visual, "-i", audio,
    "-filter_complex", filters(scene, index + 1), "-map", "[v]", "-map", scene.image ? "2:a" : "1:a",
    "-t", String(scene.seconds), "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "160k", "-af", `apad,atrim=duration=${scene.seconds}`, "-movflags", "+faststart", segment]);
  segments.push(segment);
}
const inputs = segments.flatMap((segment) => ["-i", segment]);
const nodes = segments.map((_, index) => `[${index}:v][${index}:a]`).join("");
run(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...inputs,
  "-filter_complex", `${nodes}concat=n=${segments.length}:v=1:a=1[v][a]`, "-map", "[v]", "-map", "[a]",
  "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-c:a", "aac", "-b:a", "160k",
  "-movflags", "+faststart", join(base, "hiplan-cadastro-benchmark.mp4")]);
