import type { ChatMessage } from './openai'

export interface AnthropicResponse {
  content: string
  model: string
}

export async function sendAnthropicMessage(
  messages: ChatMessage[],
  apiKey: string,
  model: string = 'claude-3-5-sonnet-20241022'
): Promise<AnthropicResponse> {
  // Map model names
  const modelMap: Record<string, string> = {
    'claude-3-5-sonnet': 'claude-3-5-sonnet-20241022',
    'claude-3-opus': 'claude-3-opus-20240229',
  }

  const anthropicModel = modelMap[model] || model

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: anthropicModel,
      max_tokens: 4096,
      messages: messages.map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
      })),
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'Anthropic API error')
  }

  const data = await response.json()
  return {
    content: data.content[0].text,
    model: data.model,
  }
}
