
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { GEMINI_MODEL } from '../constants';
import { Source } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface ImagePrompt {
  id: string;
  prompt: string;
  alt: string;
}

export const generateSubtopics = async (topic: string, style: string, depth: number, language: string): Promise<string[]> => {
  try {
    const numSubtopics = depth <= 2 ? 4 : depth <= 4 ? 6 : 8; // Increased for more comprehensiveness
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Based on the topic "${topic}", generate a list of ${numSubtopics} key subtopics or questions for a deep research report. The desired style of the report is "${style}". The requested research depth is ${depth} out of 5 (where 1 is a quick overview and 5 is expert-level analysis). The subtopics should reflect this style and depth. The output language for the subtopics must be ${language}. Return the result as a JSON array of strings.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING,
            description: "A subtopic for research."
          },
        },
        thinkingConfig: { thinkingBudget: 0 }, // Added for faster brainstorming
      },
    });

    const jsonText = response.text.trim();
    const subtopics = JSON.parse(jsonText);
    return Array.isArray(subtopics) ? subtopics.slice(0, numSubtopics) : [];
  } catch (error) {
    console.error("Error generating subtopics:", error);
    throw new Error("Failed to brainstorm subtopics. The model may have returned an unexpected format.");
  }
};

export const researchSubtopic = async (topic: string, subtopic: string, style: string, depth: number, language: string): Promise<{ content: string; sources: Source[] }> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Research the subtopic "${subtopic}" in the context of the main topic "${topic}". Provide a detailed and comprehensive analysis, aiming for a length of at least 300-500 words. The desired style of the report is "${style}", and the requested research depth is ${depth} out of 5 (where 1 is a brief overview and 5 is an expert-level analysis). Tailor the tone, level of detail, and content complexity to match these requirements. Use the provided search results to formulate your answer, focusing on factual information and providing in-depth explanations. The entire response must be in ${language}.`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const content = response.text;
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    const sources: Source[] = groundingChunks
      .map((chunk: any) => ({
        uri: chunk.web?.uri || '',
        title: chunk.web?.title || 'Untitled Source',
      }))
      .filter((source: Source) => source.uri);
      
    // Deduplicate sources
    const uniqueSources = Array.from(new Map(sources.map(item => [item.uri, item])).values());

    return { content, sources: uniqueSources };
  } catch (error) {
    console.error(`Error researching subtopic "${subtopic}":`, error);
    throw new Error(`Failed to research subtopic: ${subtopic}.`);
  }
};

export const synthesizeReport = async (topic: string, researchData: string, style: string, depth: number, language: string): Promise<string> => {
  try {
    const prompt = `You are a professional research analyst. Your task is to write a comprehensive and well-structured report on the topic: "${topic}".
The requested style for the report is "${style}".
The desired research depth is ${depth} out of 5 (where 1 is a quick overview and 5 is an expert-level analysis).
The final report must be written in ${language}.

Based on the provided research data, synthesize the information into a cohesive and comprehensive narrative.
Ensure a logical flow with:
1.  A clear introduction that sets the context for the topic.
2.  A detailed body that explores each subtopic, integrating the research findings smoothly.
3.  A concluding summary that synthesizes the key takeaways and offers final thoughts.

Do not just list the findings; integrate them into a flowing, well-written report. Use markdown for formatting (e.g., use '#' for the main title, '##' for subheadings, '*' for bullet points, and '**text**' for bold).

---BEGIN RESEARCH DATA---

${researchData}

---END RESEARCH DATA---`;
    
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });
    
    return response.text;
  } catch (error) {
    console.error("Error synthesizing report:", error);
    throw new Error("Failed to synthesize the final report.");
  }
};

export const writeArticle = async (topic: string, researchData: string, tone: string, audience: string, language: string): Promise<string> => {
  try {
    const prompt = `You are a professional blog writer. Your task is to write an engaging, well-structured, and SEO-friendly blog article on the topic: "${topic}".

The desired tone for the article is "${tone}".
The target audience is "${audience}".
The final article must be written in ${language}.

Based on the provided research data, synthesize the information into a cohesive and compelling narrative suitable for a blog post.
Ensure the article has:
1.  A catchy, attention-grabbing title.
2.  A brief introduction that hooks the reader and states the article's purpose.
3.  A detailed body with clear subheadings that explores the key points from the research. Use the research findings to provide value and insights.
4.  A concluding summary that wraps up the main points and provides a final takeaway for the reader.

Do not just list the findings; weave them into a story. Use markdown for formatting (e.g., use '#' for the main title, '##' and '###' for subheadings, '*' for bullet points, and '**text**' for bold). Make it readable and scannable.

---BEGIN RESEARCH DATA---

${researchData}

---END RESEARCH DATA---`;
    
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });
    
    return response.text;
  } catch (error) {
    console.error("Error writing article:", error);
    throw new Error("Failed to write the final article.");
  }
};

export const generateImagePrompts = async (reportContent: string, language: string): Promise<ImagePrompt[]> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Analyze the following research report, which is written in ${language}. Identify 3-5 key concepts that would be best explained with an image, diagram, or illustration. For each, generate a detailed, descriptive prompt **in English** for an AI image generation model. The prompt should be suitable for creating visually compelling and informative images. IMPORTANT: If the generated image might contain any text (like in charts, diagrams, or labels), explicitly instruct the image model to render all text in ${language}. Also provide a short, descriptive alt text for accessibility **in ${language}**. Return the result as a JSON array of objects, where each object has "id", "prompt", and "alt" keys. The 'id' should be a unique placeholder like "IMAGE_1".

---BEGIN REPORT---
${reportContent}
---END REPORT---`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "A unique placeholder ID, e.g., IMAGE_1" },
              prompt: { type: Type.STRING, description: "A detailed prompt for an image generation model." },
              alt: { type: Type.STRING, description: "Short, descriptive alt text for the image." }
            },
            required: ["id", "prompt", "alt"]
          },
        },
      },
    });

    const jsonText = response.text.trim();
    const prompts = JSON.parse(jsonText);
    return Array.isArray(prompts) ? prompts.slice(0, 5) : []; // Limit to max 5 images
  } catch (error) {
    console.error("Error generating image prompts:", error);
    // Return empty array on failure to not break the main flow
    return [];
  }
};


export const integrateImagesIntoReport = async (reportContent: string, images: { id: string; alt: string; dataUrl: string }[]): Promise<string> => {
  try {
    const imagePlaceholders = images.map(img => `Placeholder ID: ${img.id}\nAlt Text: ${img.alt}`).join('\n\n');

    const prompt = `You are a report editor. Your task is to integrate images into the following research report. I will provide the report text and a list of image placeholders with their alt text. Insert each image into the most contextually relevant location within the report using Markdown syntax. The markdown for an image should be: "![<alt text>](<data url>)". I will replace the data url later. For now, use the placeholder ID as the URL. For example: "![The alt text for IMAGE_1](IMAGE_1)".

Do not alter the report's original text content. Only insert the image markdown tags on their own lines, usually between paragraphs.

---BEGIN REPORT---
${reportContent}
---END REPORT---

---BEGIN IMAGE PLACEHOLDERS---
${imagePlaceholders}
---END IMAGE PLACEHOLDERS---

Return the full, updated report with the image markdown included.`;
    
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    });
    
    let updatedReport = response.text;

    // Replace placeholders with actual data URLs
    for (const image of images) {
        const placeholderRegex = new RegExp(`!\\[([^\\]]+)\\]\\(${image.id}\\)`, 'g');
        updatedReport = updatedReport.replace(placeholderRegex, `![${image.alt}](${image.dataUrl})`);
    }
    
    return updatedReport;
  } catch (error) {
    console.error("Error integrating images into report:", error);
    // Return original content if integration fails
    return reportContent;
  }
};

export const generateImages = async (prompt: string, aspectRatio: string): Promise<string[]> => {
  try {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: aspectRatio as "1:1" | "3:4" | "4:3" | "9:16" | "16:9",
      },
    });

    return response.generatedImages.map(img => img.image.imageBytes);
  } catch (error) {
    console.error("Error generating images:", error);
    throw new Error("Failed to generate images. Please check your prompt and try again.");
  }
};

export const editImage = async (base64ImageData: string, mimeType: string, prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64ImageData,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: prompt,
                    },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                return part.inlineData.data;
            }
        }
        
        throw new Error("The model did not return an image. It might have responded with text instead if the request was unclear.");

    } catch (error) {
        console.error("Error editing image:", error);
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("An unknown error occurred while editing the image.");
    }
};

export const chatWithImageAI = async (base64ImageData: string, mimeType: string, prompt: string): Promise<{ text: string | null; image: string | null }> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64ImageData,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: prompt,
                    },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        let text = null;
        let image = null;

        for (const part of response.candidates[0].content.parts) {
            if (part.text) {
                text = part.text;
            } else if (part.inlineData) {
                image = part.inlineData.data;
            }
        }
        
        if (!text && !image) {
             throw new Error("The model did not return any content.");
        }

        return { text, image };

    } catch (error) {
        console.error("Error in chatWithImageAI:", error);
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("An unknown error occurred during the image chat.");
    }
};
