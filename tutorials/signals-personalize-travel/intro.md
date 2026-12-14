---
title: "Learn how to build a personalized travel agent with Signals"
sidebar_label: "Introduction"
position: 1
description: "Build personalized travel experiences using Snowplow Signals to customize content and chatbot responses based on real-time user behavior."
keywords: ["Snowplow Signals", "personalization", "real-time", "travel", "chatbot", "attributes"]
date: "2025-01-21"
---

<NotebookLinks path="snowplow/documentation/blob/main/static/notebooks/signals-personalize-travel-demo.ipynb" />

Welcome to the **Build a personalized travel agent with Signals** tutorial.

[![Demo travel website showing the Southeast Asia Destinations page with a filters panel, four destination cards (Bangkok, Ho Chi Minh City, Hanoi, Penang) with ratings and category tags, and the SEA Travel Assistant chat widget open with a personalized culinary recommendations response](./images/demo-site.jpg)](./images/demo-site.jpg)

This tutorial walks you through building personalized experiences on a travel website using Snowplow Signals. You'll learn how to capture user behavior, define attributes that represent user preferences, and use these insights to customize both website content and chatbot responses in real-time.

Personalization has become essential for creating engaging user experiences. Traditional approaches often rely on static user profiles or require manual segmentation. Snowplow Signals enables dynamic personalization by processing behavioral data in real-time and making it immediately available for customization.

This tutorial is designed for developers, engineers, and analysts who want to implement real-time personalization. You'll work with a demo travel website focused on Southeast Asian destinations, creating a practical example of how behavioral data can drive personalized experiences.

You'll build a complete personalization system that captures user interests through their browsing behavior, processes this data into meaningful attributes using Snowplow Signals, and applies these insights to customize both the content displayed on the website and the responses provided by an AI-powered chatbot.

## Prerequisites

* A Snowplow account with Signals, such as the [Signals free tier](https://signals.snowplow.io/start?utm_source=docs.snowplow.io&utm_medium=referral) or [Signals enabled](/docs/signals/setup/) on your own pipeline
* The [Snowplow Inspector](https://chromewebstore.google.com/detail/snowplow-inspector/maplkdomeamdlngconidoefjpogkmljm) browser extension installed
* Familiarity with running Jupyter notebooks, either locally or in Google Colab
* [Docker](https://www.docker.com/) installed and configured
* Access to the Jupyter notebook (use the **Open in Colab** badge)
* Optional: an [OpenAI API key](https://platform.openai.com/api-keys) to customize agent responses

:::note[Snowplow account required]
Signals processes the behavioral data from the events your application sends. If you don't have a Snowplow account, sign up for the [Signals free tier](https://signals.snowplow.io/start?utm_source=docs.snowplow.io&utm_medium=referral), which includes event collection, to follow along.
:::
