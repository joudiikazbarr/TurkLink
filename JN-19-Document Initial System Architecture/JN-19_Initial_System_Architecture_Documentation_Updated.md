# JN-19 -- Initial System Architecture Documentation

**Project:** Turk Link\
**Project Type:** Importer & Exporter Marketplace Platform

------------------------------------------------------------------------

## 1. Project Overview

Turk Link is a web-based marketplace platform that connects Importers
and Exporters.

The main purpose of the platform is to help Importers discover products,
compare available products, submit individual price requests, and
communicate directly with Exporters.

The platform supports two user roles:

-   **Importer:** Searches for products, compares products, submits
    price requests, and communicates with Exporters.
-   **Exporter:** Adds and manages products, receives price requests,
    and communicates with Importers.

The platform interface and displayed content will be in English only.

## 2. User Roles and Main Components

### 2.1. Authentication

Authentication provides the following functionalities for both user
roles:

-   User Registration.
-   User Login.

Users access the platform according to their assigned role: Importer or
Exporter.

### 2.2. Importer Components

The Importer interface includes the following components:

  -----------------------------------------------------------------------
  Component               Priority                Description
  ----------------------- ----------------------- -----------------------
  Registration & Login    Must Have               Register and sign in as
                                                  an Importer.

  Browse Products         Must Have               Browse available
                                                  products.

  Search & Filter         Must Have               Search and filter
                                                  products.

  View Product Details    Must Have               View product
                                                  information and
                                                  Exporter profiles.

  Compare Products        Must Have               Compare selected
                                                  products from different
                                                  Exporters or
                                                  categories.

  Submit Price Request    Must Have               Submit an individual
                                                  price request for a
                                                  product.

  Chat & Messaging        Must Have               Start conversations
                                                  with Exporters and
                                                  exchange text messages.

  Image & File Sharing    Must Have               Send and receive images
                                                  and files through chat.

  Shopping Cart           Should Have             Collect selected
                                                  products. Each product
                                                  must have its own
                                                  separate price request.

  Notifications           Should Have             Receive relevant
                                                  notifications.

  Edit Profile            Should Have             Update profile
                                                  information.

  Settings                Should Have             Manage account
                                                  settings.
  -----------------------------------------------------------------------

### 2.3. Exporter Components

The Exporter interface includes the following components:

  -----------------------------------------------------------------------
  Component               Priority                Description
  ----------------------- ----------------------- -----------------------
  Registration & Login    Must Have               Register and sign in as
                                                  an Exporter.

  Add Products            Must Have               Add new products and
                                                  their information.

  Manage Products         Must Have               View and manage the
                                                  Exporter's own
                                                  products.

  Receive Price Requests  Must Have               View price requests
                                                  submitted by Importers.

  Chat & Messaging        Must Have               Communicate with
                                                  Importers through text
                                                  messages.

  Image & File Sharing    Must Have               Send and receive images
                                                  and files through chat.

  Edit Profile            Should Have             Update profile
                                                  information.

  Notifications           Should Have             Receive relevant
                                                  notifications.

  Settings                Should Have             Manage account
                                                  settings.
  -----------------------------------------------------------------------

## 3. System Architecture

The initial system architecture consists of the following main layers:

### 3.1. Frontend Layer

The frontend provides the user interface for Importers and Exporters.

It is responsible for displaying information, handling user
interactions, and sending requests to the backend.

**Selected frontend technologies:**

-   **React.js:** Used to build the user interface.
-   **Vite:** Used to run the frontend development server and prepare
    the project for production.
-   **JavaScript:** Used to write the frontend code and handle interface
    behavior.
-   **CSS:** Used to style and design the user interface.

The frontend supports the following functionalities:

-   User Registration and Login.
-   Product Browsing and Searching.
-   Product Details Display.
-   Product Comparison.
-   Shopping Cart.
-   Price Request Submission.
-   Chat and Messaging.
-   Image and File Sharing.
-   Profile and Settings.

### 3.2. Backend Layer

The backend is based on Python and Django, with Django REST Framework
(DRF) for developing REST APIs.

**Selected backend technologies:**

-   **Python:** The programming language used for backend development.
-   **Django:** The framework used for backend development.
-   **Django REST Framework (DRF):** A toolkit used to build REST APIs.

The backend handles the application's main operations, including:

-   User Authentication.
-   Importer and Exporter Role Separation.
-   Product Management.
-   Search and Filtering.
-   Product Comparison.
-   Price Request Management.
-   Chat and Messaging.
-   Image and File Sharing.
-   Shopping Cart Management.
-   Profile and Settings Management.
-   Notifications.

### 3.3. Database Layer

The database layer is responsible for storing, organizing, and
retrieving application data.

**Selected database technologies:**

-   **Supabase:** A backend platform that provides database and storage
    services.
-   **PostgreSQL:** A relational database management system used to
    store structured application data.
-   **Supabase Storage:** Used to store and manage images and files.
-   **SQL:** A query language used to interact with the PostgreSQL
    database.

The stored information includes:

-   User Accounts and Profiles.
-   Importer and Exporter Information.
-   Product Information.
-   Price Requests.
-   Conversations and Messages.
-   Images and File Information.
-   Shopping Cart Data.
-   Notifications.

## 4. System Architecture Diagram

The following diagram illustrates the main components of Turk Link and
how the frontend, backend, database, and file storage are connected.

![Turk Link System Architecture Diagram](Turk_Link_System_Architecture_Diagram.jpg)

### 4.1. Component Connections

-   **React.js and Backend:** The frontend sends HTTP requests to the
    backend through REST APIs.
-   **Vite:** Supports frontend development and production builds; it is
    not a separate application layer that handles user requests after
    deployment.
-   **Django and PostgreSQL:** Django connects to PostgreSQL through
    database connection settings and its database tools (ORM). SQL can
    also be used to query and manage PostgreSQL data.
-   **Django and Supabase Storage:** The backend communicates with
    Supabase Storage through its API or an appropriate client library to
    upload and retrieve files.
-   **PostgreSQL and Supabase Storage:** Product and message records can
    store file references or paths, while the actual image and file
    contents are stored in Supabase Storage.

## 5. Main Data Flows

### 5.1. Authentication Flow

1.  The user opens the application.
2.  The user registers or logs in.
3.  The frontend sends the authentication request to the backend through
    a REST API.
4.  The backend processes the request and verifies the user's
    credentials.
5.  The user accesses the platform according to their assigned role.

### 5.2. Product Management Flow

1.  The Exporter enters product information through the frontend.
2.  The frontend sends the product information to the backend.
3.  The backend processes the submitted information.
4.  The product information is stored in PostgreSQL.
5.  Importers can browse and view available products.

### 5.3. Product Search and Comparison Flow

1.  The Importer searches for available products.
2.  The Importer applies search and filtering options.
3.  The frontend sends the search request to the backend.
4.  The backend retrieves matching products from PostgreSQL.
5.  The results are displayed to the Importer.
6.  The Importer can select products from different Exporters or
    categories for comparison.

### 5.4. Price Request Flow

1.  The Importer selects a specific product.
2.  The Importer submits a price request for that product.
3.  The frontend sends the request to the backend.
4.  The backend processes and stores the price request in PostgreSQL.
5.  The Exporter can view incoming price requests.

Each price request must be associated with a specific product.

Each product has its own independent price request. The Shopping Cart
does not create a collective or combined price request.

### 5.5. Chat and Messaging Flow

1.  An Importer can start a conversation from a Product Details page or
    an Exporter Profile.
2.  An Importer or Exporter sends a message.
3.  The frontend sends the message to the backend.
4.  The backend processes and stores the conversation and messages in
    PostgreSQL.
5.  The intended user can access the conversation and exchange messages.

Users can exchange:

-   Text Messages.
-   Images.
-   Files.

Conversations remain saved and accessible when users return to the
platform.

Chat is independent of the Price Request workflow. A Price Request is
not required before starting a conversation.

### 5.6. Shopping Cart Flow

1.  The Importer selects products and adds them to the Shopping Cart.
2.  The selected products are collected in the cart.
3.  The Importer can submit an individual price request for each
    product.

The Shopping Cart does not generate a combined price request.

### 5.7. Image and File Storage Flow

1.  A user selects an image or file through the frontend.
2.  The frontend sends the file to the backend.
3.  The backend processes the upload and communicates with Supabase
    Storage.
4.  Supabase Storage stores the actual file.
5.  The backend can store the file reference or path in PostgreSQL when
    needed.
6.  The application uses the stored reference to retrieve or display the
    file when authorized.
