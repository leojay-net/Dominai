# Doma Smart Contracts API

## Protocol Overview

Below is a brief overview of the Smart Contracts that form Doma Protocol.

<img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2Fz4GpfoIsjS02Chl7q6Hz%2Ffile.excalidraw.svg?alt=media&#x26;token=ad9acd02-2708-4179-b6c2-8ba4a5b00cb5" alt="" class="gitbook-drawing">

* **Doma Record:** Main contract that holds information about a domain and issues Name Tokens. Serves as a coordination point for cross-chain operations. Exposes a Registrar-facing API that provides a full suite of operations to manage domains.
* **Doma Forwarder:** [EIP-2771](https://eips.ethereum.org/EIPS/eip-2771) Trusted Forwarder, that relays meta transactions from a Registrar to Doma Record contract. Optional, since Registrars can submit transactions directly to the Doma Record contract.
* **Doma Gateway:** [ERC-7786](https://erc7786.org/) Gateway Sourc&#x65;**,** deployed on each supported chain. This contract allows sending messages to contracts on other chains.
* **Proxy Doma Record:** Supporting contract, facilitates communication between users and contracts on each tokenization chain with the Doma Record contract. Used to abstract Doma Chain from end-users and provides core domain-management operations (like claiming and bridging).
* **Ownership Token:** Regular [ERC-721 ](https://eips.ethereum.org/EIPS/eip-721)NFT contract (or equivalent on non-EVM chains), with some modifications to support expiration and compliance operations.

## EVM-compatible chains

### **Proxy Doma Record Contracts**

Methods on this contract require protocol fees to be paid by a user. Fees are denominated in USDC, but are paid in native gas coin.

#### **Request Tokenization**

This method requires a voucher signed by a sponsoring Registrar using [EIP-712 ](https://eips.ethereum.org/EIPS/eip-712)standard. This voucher is obtained when user initiates a tokenization on a Registrar.

```solidity
/**
 * @notice Request tokenization of given names.
 * Relays message to Doma Record contract on Doma Chain, for Registrar to approve or reject.
 * @param voucher Tokenization voucher. Used to pre-clear tokenization, before final approval.
 * @param signature Signature of the voucher, signed by a Registrar.
 */
function requestTokenization(
    TokenizationVoucher calldata voucher,
    bytes calldata signature
) public payable;

 /**
 * @notice Tokenization voucher, obtained from a Registrar.
 * @param names List of names to tokenize.
 * @param nonce Unique nonce to prevent voucher reuse (replay attacks).
 * @param expiresAt Expiration date of the voucher (UNIX seconds).
 * @param ownerAddress Minted Ownership Token owner address. Must be equal to transaction sender.
 */
struct TokenizationVoucher {
    IDomaRecord.NameInfo[] names;
    uint256 nonce;
    uint256 expiresAt;
    address ownerAddress;
}
```

#### **Claim Domain Ownership**

This method requires a proof of provided contacts voucher signed by either Doma PII Storage, or by Registrar. Can only be called on a chain with a valid Ownership token. Will work even if domain is in expired state, to be able to claim and renew.

```solidity
/**
* @notice Claim ownership of a given Domain, using Ownership token.
* Relays message to Doma Record contract on Doma Chain.
* @param tokenId Id of an Ownership Token.
* @param isSynthetic Whether it's a regular or permissioned (synthetic) ownership token.
* @param proofOfContactsVoucher Voucher that proves Registrant contact information has been verified and stored in an off-chain storage.
* @param signature Signature of the voucher, signed by an off-chain storage (either Registrar or Doma-provided storage).
*/
function claimOwnership(
   uint256 tokenId,
   bool isSynthetic,
   ProofOfContactsVoucher calldata proofOfContactsVoucher,
   bytes calldata signature
) public payable;

/**
* @notice Proof of Contacts voucher, obtained from a Registrar or Doma-provided storage.
* @param registrantHandle Handle of a registrant in an off-chain storage.
* @param proofSource Source of the proof-of-contacts voucher. 1 - Registrar, 2 - Doma.
* @param nonce Unique nonce to prevent voucher reuse (replay attacks).
* @param expiresAt Expiration date of the voucher (UNIX seconds).
*/
struct ProofOfContactsVoucher {
   uint256 registrantHandle;
   IDomaRecord.ProofOfContactsSource proofSource;
   uint256 nonce;
   uint256 expiresAt;
}
```

#### **Bridge**

Move token to another supported chain, can only be called on a source chain.

<pre class="language-solidity"><code class="lang-solidity"><strong>/**
</strong>* @notice Move token to another chain.
* Relays message to Doma Record contract on Doma Chain.
* @param tokenId Id of an Ownership Token.
* @param isSynthetic Whether it's a regular or permissioned (synthetic) ownership token.
* @param targetChainId CAIP-2 Chain ID of the target chain.
* @param targetOwnerAddress Wallet address on a target chain.
*/
function bridge(
   uint256 tokenId,
   bool isSynthetic,
   string calldata targetChainId,
   string calldata targetOwnerAddress
) public payable;
</code></pre>

#### Detokenize

Request domain detokenization. Will only work with an Ownership token, and requires domain ownership to be claimed. Method does not require fees. Synthetic Ownership Token could be used only if there's no other Synthetic Token in existence.

```solidity
/**
* @dev Request detokenization of a Domain, using Ownership token.
* Relays message to Doma Record contract on Doma Chain, for validation and further processing.
* @param tokenId Id of an Ownership Token.
* @param isSynthetic Whether it's a regular or permissioned (synthetic) ownership token.
*/
function requestDetokenization(uint256 tokenId, bool isSynthetic) public;
```

### **Ownership Token Contract**

Ownership token contract is a regular ERC-721 token with some additional functionality and restrictions:

* Additional `expirationOf` function is provided to check expiration date. After expiration, token will become non-transferrable, and could either be renewed or deleted by a registrar.
* Additional `registrarOf` function is provided to get owning registrar IANA id.
* Token could be burned by a Registrar, if conditions are met (domain is claimed by a current token owner).
* Registrar retains the right to burn token even if conditions are not met (domain is not claimed by a current token owner), for compliance reason (e.g. in case of lost UDRP dispute over the domain).
* Registrar can lock token transfer for compliance reasons (e.g. in case of UDPR dispute is in progress).
* [ERC-2981](https://eips.ethereum.org/EIPS/eip-2981) standard is used to configure roaylties information.

#### Get Expiration Date

```solidity
/**
* @notice Returns expiration date for a token. After this date, token transfer will be blocked.
* @param id Token ID.
* @return uint256 Unix timestamp in seconds.
*/
function expirationOf(uint256 id) external view returns (uint256) {
   return _expirations[id];
}
```

#### Get Registrar IANA id

```solidity
/**
* @notice Returns registrar IANA ID for a token.
* @param id Token ID.
* @return uint256 Registrar IANA ID.
*/
function registrarOf(uint256 id) external view returns (uint256) {
   return _registrarIanaIds[id];
}
```

#### Get Transfer Lock Status

```solidity
/**
* @notice Returns transfer lock status for a token. If 'true', token cannot be transferred.
* @param id Token ID.
*/
function lockStatusOf(uint256 id) external view returns (bool) {
   return _transferLocks[id];
}
```

#### Non-Standard Events

In additional to standard ERC-721 events, new events are emitted to track tokens lifecycle.

<pre class="language-solidity"><code class="lang-solidity"><strong>/**
</strong>* @notice Emitted when an ownership token is minted.
* Emitted together with standard ERC-721 Transfer event, but contains additional information.
* @param tokenId The ID of the ownership token.
* @param registrarIanaId The IANA ID of a sponsoring registrar.
* @param to The address that received the ownership token.
* @param sld The second-level domain of the name. E.g. "example" in "example.com".
* @param tld The top-level domain of the name. E.g. "com" in "example.com".
* @param expiresAt The expiration date of the name (UNIX seconds).
* @param correlationId Correlation id associated with a mint event. Used by registrars to track on-chain operations.
*/
event OwnershipTokenMinted(
   uint256 indexed tokenId,
   uint256 registrarIanaId,
   address to,
   string sld,
   string tld,
   uint256 expiresAt,
   string correlationId
);
<strong>
</strong><strong>/**
</strong>* @notice Emitted when name token is renewed.
* @param tokenId The ID of the name token.
* @param expiresAt The expiration date of the name token (UNIX seconds).
* @param correlationId Correlation id associated with a renewal event. Used by registrars to track on-chain operations.
*/
event NameTokenRenewed(uint256 indexed tokenId, uint256 expiresAt, string correlationId);

/**
* @notice Emitted when name token is burned.
* Similar to ERC721 `Transfer` event with zero `to`, but with an additional correlation id included.
* @param tokenId The ID of the name token.
* @param owner Owner address at the time of burning.
* @param correlationId Correlation id associated with a burn event. Used by registrars to track on-chain operations.
*/
event NameTokenBurned(uint256 indexed tokenId, address owner, string correlationId);

/**
* @notice Emitted when name token is locked or unlocked.
* @param tokenId The ID of the name token.
* @param isTransferLocked Whether token transfer is locked or not.
* @param correlationId Correlation id associated with a lock status change event. Used by registrars to track on-chain operations.
*/
event LockStatusChanged(uint256 indexed tokenId, bool isTransferLocked, string correlationId);

/**
* @notice Emitted when metadata is updated for a token.
* Can happen when token is renewed.
* Follows IERC4906 Metadata Update Extension.
*/
event MetadataUpdate(uint256 tokenId);
</code></pre>

## Solana

On Solana, Doma Protocol integrates with Solana Records Service (SRS) program to issue and tokenize domains.

<img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2Fhko3V860K0SjbfGLLky7%2Ffile.excalidraw.svg?alt=media&#x26;token=39bfb596-e766-4446-9871-18f7903534e4" alt="" class="gitbook-drawing">

* Doma Protocol owns a Permissioned Class on the SRS program, which is used to issue and manage tokenized domains.
* [Token 22](https://spl.solana.com/token-2022) is used as an underlying NFT standard.
* SRS Program retains full control over minted NFTs (since it can sign on behalf of mint account, which has full authority delegation), so compliance operations are performed through SRS, using Proxy Doma Record PDA as a Class Authority to authorize operations.
* Doma Gateway exists as part of Proxy Doma Record Program.


# Doma Multi-Chain Subgraph

Doma Subgraph could be used to get consolidated data about names tokenized on Doma Protocol. This data includes information about names, name tokens, and associated activities. Also, it includes aggregated marketplaces offers and listing information.

Endpoints:

* Testnet: [https://api-testnet.doma.xyz/graphql](https://api-testnet.doma.xyz/graphql)
* Mainnet: _Coming soon..._

## Queries

### `names`

Get paginated list of tokenized names, with optional filters and sorting.

| Argument           | Type                                                   | Description                                          |
| ------------------ | ------------------------------------------------------ | ---------------------------------------------------- |
| `skip`             | `Int`                                                  | Number of records to skip for pagination.            |
| `take`             | `Int`                                                  | Number of records to return per page (max 100).      |
| `ownedBy`          | `[AddressCAIP10!]`                                     | Filter by owner addresses (CAIP-10 format).          |
| `claimStatus`      | [`NamesQueryClaimStatus`](#type-namesqueryclaimstatus) | Filter by claim status (CLAIMED, UNCLAIMED, or ALL). |
| `name`             | `String`                                               | Filter by name (domain).                             |
| `networkIds`       | `[String!]`                                            | Filter by network IDs (CAIP-2 format).               |
| `registrarIanaIds` | `[Int!]`                                               | Filter by registrar IANA IDs.                        |
| `tlds`             | `[String!]`                                            | Filter by TLDs.                                      |
| `sortOrder`        | [`SortOrderType`](#type-sortordertype)                 | Sort order for names (DESC or ASC). Default is DESC. |

**Returns:** [`PaginatedNamesResponse!`](#type-paginatednamesresponse)

### `name`

Get information about a specific tokenized name.

| Argument | Type      | Description                |
| -------- | --------- | -------------------------- |
| `name`   | `String!` | Name to fetch information. |

**Returns:** [`NameModel!`](#type-namemodel)

### `tokens`

Get paginated list of tokens, with optional filters and sorting.

| Argument | Type      | Description                                     |
| -------- | --------- | ----------------------------------------------- |
| `skip`   | `Int`     | Number of records to skip for pagination.       |
| `take`   | `Int`     | Number of records to return per page (max 100). |
| `name`   | `String!` | Name (domain) to query tokens for.              |

**Returns:** [`PaginatedTokensResponse!`](#type-paginatedtokensresponse)

### `token`

Get information about a specific token by its ID.

| Argument  | Type      | Description                    |
| --------- | --------- | ------------------------------ |
| `tokenId` | `String!` | Token id to fetch information. |

**Returns:** [`TokenModel!`](#type-tokenmodel)

### `command`

Get information about a specific command by its correlation ID. Useful to track status of client-initiated operations (e.g. bridging a name).

| Argument        | Type      | Description                                          |
| --------------- | --------- | ---------------------------------------------------- |
| `correlationId` | `String!` | Command correlation (relay) id to fetch information. |

**Returns:** [`CommandModel!`](#type-commandmodel)

### `nameActivities`

Get paginated list of activities related to a specific name.

| Argument    | Type                                         | Description                                               |
| ----------- | -------------------------------------------- | --------------------------------------------------------- |
| `name`      | `String!`                                    | Name (domain) to query activities for.                    |
| `skip`      | `Float`                                      | Number of records to skip for pagination.                 |
| `take`      | `Float`                                      | Number of records to return per page (max 100).           |
| `type`      | [`NameActivityType`](#type-nameactivitytype) | Filter by activity type.                                  |
| `sortOrder` | [`SortOrderType`](#type-sortordertype)       | Sort order for activities (DESC or ASC). Default is DESC. |

**Returns:** [`PaginatedNameActivitiesResponse!`](#type-paginatednameactivitiesresponse)

### `tokenActivities`

Get paginated list of activities related to a specific token.

| Argument    | Type                                           | Description                                               |
| ----------- | ---------------------------------------------- | --------------------------------------------------------- |
| `tokenId`   | `String!`                                      | Token ID to query activities for.                         |
| `skip`      | `Float`                                        | Number of records to skip for pagination.                 |
| `take`      | `Float`                                        | Number of records to return per page (max 100).           |
| `type`      | [`TokenActivityType`](#type-tokenactivitytype) | Filter by activity type.                                  |
| `sortOrder` | [`SortOrderType`](#type-sortordertype)         | Sort order for activities (DESC or ASC). Default is DESC. |

**Returns:** [`PaginatedTokenActivitiesResponse!`](#type-paginatedtokenactivitiesresponse)

### `listings`

Get paginated list of "Buy Now" secondary sale listings for tokenized names, with optional filters.

| Argument           | Type        | Description                                     |
| ------------------ | ----------- | ----------------------------------------------- |
| `skip`             | `Float`     | Number of records to skip for pagination.       |
| `take`             | `Float`     | Number of records to return per page (max 100). |
| `tlds`             | `[String!]` | Filter by TLDs.                                 |
| `createdSince`     | `DateTime`  | Filter listings created since this date.        |
| `sld`              | `String`    | Second-level domain (SLD) name.                 |
| `networkIds`       | `[String!]` | Filter by network IDs (CAIP-2 format).          |
| `registrarIanaIds` | `[Int!]`    | Filter by registrar IANA IDs.                   |

**Returns:** [`PaginatedNameListingsResponse!`](#type-paginatednamelistingsresponse)

### `offers`

Get paginated list of offers for tokenized names, with optional filters.

| Argument    | Type                                   | Description                                           |
| ----------- | -------------------------------------- | ----------------------------------------------------- |
| `tokenId`   | `String`                               | Token ID to query offers for.                         |
| `offeredBy` | `[AddressCAIP10!]`                     | Filter by offerer addresses (CAIP-10 format).         |
| `skip`      | `Float`                                | Number of records to skip for pagination.             |
| `take`      | `Float`                                | Number of records to return per page (max 100).       |
| `status`    | [`OfferStatus`](#type-offerstatus)     | Filter by offer status (ACTIVE, EXPIRED, All).        |
| `sortOrder` | [`SortOrderType`](#type-sortordertype) | Sort order for offers (DESC or ASC). Default is DESC. |

**Returns:** [`PaginatedNameOffersResponse!`](#type-paginatednameoffersresponse)

### `nameStatistics`

Get statistics for a specific tokenized name.

| Argument  | Type      | Description                                                                 |
| --------- | --------- | --------------------------------------------------------------------------- |
| `tokenId` | `String!` | Name Ownership Token ID that identifies a name to retrieve statistics from. |

**Returns:** [`NameStatisticsModel!`](#type-namestatisticsmodel)

## Mutations

### `generateMetadata`

Generate metadata for a list of tokens based on their attributes. Useful to pre-create metadata before generating synthetic tokens.

| Argument | Type                                                                                   | Description                                        |
| -------- | -------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `tokens` | [`[TokenMetadataGenerationRequestInput!]!`](#type-tokenmetadatagenerationrequestinput) | List of synthetic tokens to generate metadata for. |

**Returns:** `[String!]!`

### `initiateEmailVerification`

Initiate email verification process for a given email address. Used to verify contact information before claiming a tokenized name.

| Argument | Type      | Description                                   |
| -------- | --------- | --------------------------------------------- |
| `email`  | `String!` | Email address to initiate email verification. |

**Returns:** `Boolean!`

### `completeEmailVerification`

Complete email verification process by providing the verification code sent to the email address. Returns a proof of email verification that can be used to upload registrant contacts.

| Argument | Type      | Description                                   |
| -------- | --------- | --------------------------------------------- |
| `code`   | `String!` | Email verification code.                      |
| `email`  | `String!` | Email that was used to initiate verification. |

**Returns:** `String!`

### `uploadRegistrantContacts`

Upload registrant contact information along with proof of email verification. This is used to claim a tokenized name and associate it with the provided contact details.

| Argument                 | Type                                                      | Description                                                                            |
| ------------------------ | --------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `contact`                | [`RegistrantContactInput!`](#type-registrantcontactinput) | Registrant contact information.                                                        |
| `emailVerificationProof` | `String!`                                                 | Proof of email verification, obtained after completing the email verification process. |
| `networkId`              | `String!`                                                 | Network ID (CAIP-2 format) where the name is being claimed.                            |
| `registrarIanaId`        | `Int!`                                                    | IANA ID of the registrar where the name is being claimed.                              |

**Returns:** [`ProofOfContactsVoucherResponseModel!`](#type-proofofcontactsvoucherresponsemodel)

### `uploadVerifiedRegistrantContacts`

Upload verified registrant contact information without email verification proof. This is used to claim a tokenized name with pre-verified email. Requires additional VERIFIED\_CONTACTS\_UPLOAD permission to use.

| Argument          | Type                                                      | Description                                                                |
| ----------------- | --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `contact`         | [`RegistrantContactInput!`](#type-registrantcontactinput) | Registrant contact information, including name, email, address, and phone. |
| `networkId`       | `String!`                                                 | Network ID (CAIP-2 format) where the name is being claimed.                |
| `registrarIanaId` | `Int!`                                                    | IANA ID of the registrar where the name is being claimed.                  |

**Returns:** [`ProofOfContactsVoucherResponseModel!`](#type-proofofcontactsvoucherresponsemodel)

## Models

### `ChainModel` <a href="#type-chainmodel" id="type-chainmodel"></a>

Blockchain network information.

| Field       | Type      | Description                     |
| ----------- | --------- | ------------------------------- |
| `name`      | `String!` | Name of the blockchain network. |
| `networkId` | `String!` | Network ID in CAIP-2 format.    |

### `PaymentInfoModel` <a href="#type-paymentinfomodel" id="type-paymentinfomodel"></a>

Payment information for token transactions.

| Field            | Type      | Description                                   |
| ---------------- | --------- | --------------------------------------------- |
| `price`          | `BigInt!` | Price of the token in the specified currency. |
| `tokenAddress`   | `String!` | Contract address of the payment token.        |
| `currencySymbol` | `String!` | Symbol of the currency used for payment.      |

### `RegistrarModel` <a href="#type-registrarmodel" id="type-registrarmodel"></a>

| Field          | Type         | Description                      |
| -------------- | ------------ | -------------------------------- |
| `name`         | `String!`    | Registrar name.                  |
| `ianaId`       | `ID!`        | IANA ID of the registrar.        |
| `publicKeys`   | `[String!]!` | Registrar public keys.           |
| `websiteUrl`   | `String`     | Registrar website URL.           |
| `supportEmail` | `String`     | Registrar support email address. |

### `CommandModel` <a href="#type-commandmodel" id="type-commandmodel"></a>

Command information for tracking client-initiated operations.

| Field             | Type                                                 | Description                                      |
| ----------------- | ---------------------------------------------------- | ------------------------------------------------ |
| `type`            | [`CommandType!`](#type-commandtype)                  | Type of command.                                 |
| `status`          | [`CommandStatus!`](#type-commandstatus)              | Status of the command.                           |
| `source`          | [`CommandSource!`](#type-commandsource)              | Source of the command.                           |
| `serverCommandId` | `String!`                                            | Server command ID.                               |
| `clientCommandId` | `String!`                                            | Client command ID.                               |
| `failureReason`   | [`CommandFailureReason`](#type-commandfailurereason) | Reason for command failure, if any.              |
| `registrar`       | [`RegistrarModel`](#type-registrarmodel)             | Registrar associated with the command.           |
| `createdAt`       | `DateTime!`                                          | Date and time when the command was created.      |
| `updatedAt`       | `DateTime!`                                          | Date and time when the command was last updated. |

### `NameServerModel` <a href="#type-nameservermodel" id="type-nameservermodel"></a>

Nameserver information.

| Field     | Type      | Description                                       |
| --------- | --------- | ------------------------------------------------- |
| `ldhName` | `String!` | LDH (Letter-Digit-Hyphen) name of the nameserver. |

### `CurrencyModel` <a href="#type-currencymodel" id="type-currencymodel"></a>

Currency information.

| Field      | Type      | Description                          |
| ---------- | --------- | ------------------------------------ |
| `name`     | `String!` | Currency name.                       |
| `symbol`   | `String!` | Currency symbol.                     |
| `decimals` | `Int!`    | Number of decimals for the currency. |

### `ListingModel` <a href="#type-listingmodel" id="type-listingmodel"></a>

Secondary sale listing for a tokenized name.

| Field            | Type                                    | Description                                      |
| ---------------- | --------------------------------------- | ------------------------------------------------ |
| `id`             | `ID!`                                   | Listing ID.                                      |
| `externalId`     | `String!`                               | External order ID.                               |
| `price`          | `BigInt!`                               | Listing price.                                   |
| `offererAddress` | `AddressCAIP10!`                        | Offerer address in CAIP-10 format.               |
| `orderbook`      | [`OrderbookType!`](#type-orderbooktype) | Orderbook type.                                  |
| `currency`       | [`CurrencyModel!`](#type-currencymodel) | Currency used for the listing.                   |
| `expiresAt`      | `DateTime!`                             | Expiration date of the listing.                  |
| `createdAt`      | `DateTime!`                             | Date and time when the listing was created.      |
| `updatedAt`      | `DateTime!`                             | Date and time when the listing was last updated. |

### `OfferModel` <a href="#type-offermodel" id="type-offermodel"></a>

Offer for a tokenized name.

| Field            | Type                                    | Description                               |
| ---------------- | --------------------------------------- | ----------------------------------------- |
| `id`             | `ID!`                                   | Offer ID.                                 |
| `externalId`     | `String!`                               | External offer ID.                        |
| `price`          | `BigInt!`                               | Offer price.                              |
| `offererAddress` | `AddressCAIP10!`                        | Offerer address in CAIP-10 format.        |
| `orderbook`      | [`OrderbookType!`](#type-orderbooktype) | Orderbook type.                           |
| `currency`       | [`CurrencyModel!`](#type-currencymodel) | Currency used for the offer.              |
| `expiresAt`      | `DateTime!`                             | Expiration date of the offer.             |
| `createdAt`      | `DateTime!`                             | Date and time when the offer was created. |

### `TokenModel` <a href="#type-tokenmodel" id="type-tokenmodel"></a>

Tokenized name ownership information.

| Field                   | Type                                      | Description                                     |
| ----------------------- | ----------------------------------------- | ----------------------------------------------- |
| `tokenId`               | `ID!`                                     | Token ID.                                       |
| `networkId`             | `String!`                                 | Network ID in CAIP-2 format.                    |
| `ownerAddress`          | `AddressCAIP10!`                          | Owner address in CAIP-10 format.                |
| `type`                  | [`TokenType!`](#type-tokentype)           | Type of token.                                  |
| `startsAt`              | `DateTime`                                | Start date of the token validity.               |
| `expiresAt`             | `DateTime!`                               | Expiration date of the token.                   |
| `activities`            | [`[TokenActivity!]`](#type-tokenactivity) | List of activities for the token.               |
| `explorerUrl`           | `String!`                                 | Explorer URL for the token.                     |
| `tokenAddress`          | `String!`                                 | Token contract address.                         |
| `createdAt`             | `DateTime!`                               | Date and time when the token was created.       |
| `chain`                 | [`ChainModel!`](#type-chainmodel)         | Blockchain network information.                 |
| `listings`              | [`[ListingModel!]`](#type-listingmodel)   | Listings associated with the token.             |
| `openseaCollectionSlug` | `String`                                  | OpenSea collection slug for the token contract. |

### `TokenMintedActivity` <a href="#type-tokenmintedactivity" id="type-tokenmintedactivity"></a>

Activity representing a token mint.

| Field       | Type                                            | Description                                    |
| ----------- | ----------------------------------------------- | ---------------------------------------------- |
| `type`      | [`TokenActivityType!`](#type-tokenactivitytype) | Type of token activity.                        |
| `networkId` | `String!`                                       | Network ID in CAIP-2 format.                   |
| `txHash`    | `String`                                        | Transaction hash associated with the activity. |
| `finalized` | `Boolean!`                                      | Whether the activity is finalized on-chain.    |
| `tokenId`   | `String!`                                       | Token ID.                                      |
| `createdAt` | `DateTime!`                                     | Date and time when the activity was created.   |

### `TokenTransferredActivity` <a href="#type-tokentransferredactivity" id="type-tokentransferredactivity"></a>

Activity representing a token transfer.

| Field             | Type                                            | Description                                    |
| ----------------- | ----------------------------------------------- | ---------------------------------------------- |
| `type`            | [`TokenActivityType!`](#type-tokenactivitytype) | Type of token activity.                        |
| `networkId`       | `String!`                                       | Network ID in CAIP-2 format.                   |
| `txHash`          | `String`                                        | Transaction hash associated with the activity. |
| `finalized`       | `Boolean!`                                      | Whether the activity is finalized on-chain.    |
| `tokenId`         | `String!`                                       | Token ID.                                      |
| `createdAt`       | `DateTime!`                                     | Date and time when the activity was created.   |
| `transferredTo`   | `String!`                                       | Address the token was transferred to.          |
| `transferredFrom` | `String!`                                       | Address the token was transferred from.        |

### `TokenListedActivity` <a href="#type-tokenlistedactivity" id="type-tokenlistedactivity"></a>

Activity representing a token listing in the marketplace.

| Field       | Type                                            | Description                                    |
| ----------- | ----------------------------------------------- | ---------------------------------------------- |
| `type`      | [`TokenActivityType!`](#type-tokenactivitytype) | Type of token activity.                        |
| `networkId` | `String!`                                       | Network ID in CAIP-2 format.                   |
| `txHash`    | `String`                                        | Transaction hash associated with the activity. |
| `finalized` | `Boolean!`                                      | Whether the activity is finalized on-chain.    |
| `tokenId`   | `String!`                                       | Token ID.                                      |
| `createdAt` | `DateTime!`                                     | Date and time when the activity was created.   |
| `orderId`   | `String!`                                       | Unique identifier for the marketplace order.   |
| `startsAt`  | `DateTime`                                      | Date and time when the listing becomes active. |
| `expiresAt` | `DateTime!`                                     | Date and time when the listing expires.        |
| `seller`    | `String!`                                       | Address of the token seller.                   |
| `buyer`     | `String`                                        | Address of the token buyer, if applicable.     |
| `payment`   | [`PaymentInfoModel!`](#type-paymentinfomodel)   | Payment details for the listing.               |
| `orderbook` | [`OrderbookType!`](#type-orderbooktype)         | Type of orderbook where the token is listed.   |

### `TokenOfferReceivedActivity` <a href="#type-tokenofferreceivedactivity" id="type-tokenofferreceivedactivity"></a>

Activity representing an offer received for a token.

| Field       | Type                                            | Description                                      |
| ----------- | ----------------------------------------------- | ------------------------------------------------ |
| `type`      | [`TokenActivityType!`](#type-tokenactivitytype) | Type of token activity.                          |
| `networkId` | `String!`                                       | Network ID in CAIP-2 format.                     |
| `txHash`    | `String`                                        | Transaction hash associated with the activity.   |
| `finalized` | `Boolean!`                                      | Whether the activity is finalized on-chain.      |
| `tokenId`   | `String!`                                       | Token ID.                                        |
| `createdAt` | `DateTime!`                                     | Date and time when the activity was created.     |
| `orderId`   | `String!`                                       | Unique identifier for the marketplace order.     |
| `expiresAt` | `DateTime!`                                     | Date and time when the offer expires.            |
| `buyer`     | `String!`                                       | Address of the potential buyer making the offer. |
| `seller`    | `String!`                                       | Address of the token seller receiving the offer. |
| `payment`   | [`PaymentInfoModel!`](#type-paymentinfomodel)   | Payment details for the offer.                   |
| `orderbook` | [`OrderbookType!`](#type-orderbooktype)         | Type of orderbook where the offer was made.      |

### `TokenListingCancelledActivity` <a href="#type-tokenlistingcancelledactivity" id="type-tokenlistingcancelledactivity"></a>

Activity representing a cancelled token listing.

| Field       | Type                                            | Description                                            |
| ----------- | ----------------------------------------------- | ------------------------------------------------------ |
| `type`      | [`TokenActivityType!`](#type-tokenactivitytype) | Type of token activity.                                |
| `networkId` | `String!`                                       | Network ID in CAIP-2 format.                           |
| `txHash`    | `String`                                        | Transaction hash associated with the activity.         |
| `finalized` | `Boolean!`                                      | Whether the activity is finalized on-chain.            |
| `tokenId`   | `String!`                                       | Token ID.                                              |
| `createdAt` | `DateTime!`                                     | Date and time when the activity was created.           |
| `orderId`   | `String!`                                       | Unique identifier for the cancelled marketplace order. |
| `reason`    | `String`                                        | Reason for cancelling the listing, if provided.        |
| `orderbook` | [`OrderbookType!`](#type-orderbooktype)         | Type of orderbook where the listing was cancelled.     |

### `TokenOfferCancelledActivity` <a href="#type-tokenoffercancelledactivity" id="type-tokenoffercancelledactivity"></a>

Activity representing a cancelled offer for a token.

| Field       | Type                                            | Description                                            |
| ----------- | ----------------------------------------------- | ------------------------------------------------------ |
| `type`      | [`TokenActivityType!`](#type-tokenactivitytype) | Type of token activity.                                |
| `networkId` | `String!`                                       | Network ID in CAIP-2 format.                           |
| `txHash`    | `String`                                        | Transaction hash associated with the activity.         |
| `finalized` | `Boolean!`                                      | Whether the activity is finalized on-chain.            |
| `tokenId`   | `String!`                                       | Token ID.                                              |
| `createdAt` | `DateTime!`                                     | Date and time when the activity was created.           |
| `orderId`   | `String!`                                       | Unique identifier for the cancelled marketplace order. |
| `reason`    | `String`                                        | Reason for cancelling the offer, if provided.          |
| `orderbook` | [`OrderbookType!`](#type-orderbooktype)         | Type of orderbook where the offer was cancelled.       |

### `TokenPurchasedActivity` <a href="#type-tokenpurchasedactivity" id="type-tokenpurchasedactivity"></a>

Activity representing a token purchase in the marketplace.

| Field         | Type                                            | Description                                      |
| ------------- | ----------------------------------------------- | ------------------------------------------------ |
| `type`        | [`TokenActivityType!`](#type-tokenactivitytype) | Type of token activity.                          |
| `networkId`   | `String!`                                       | Network ID in CAIP-2 format.                     |
| `txHash`      | `String`                                        | Transaction hash associated with the activity.   |
| `finalized`   | `Boolean!`                                      | Whether the activity is finalized on-chain.      |
| `tokenId`     | `String!`                                       | Token ID.                                        |
| `createdAt`   | `DateTime!`                                     | Date and time when the activity was created.     |
| `orderId`     | `String!`                                       | Unique identifier for the marketplace order.     |
| `purchasedAt` | `DateTime!`                                     | Date and time when the token was purchased.      |
| `seller`      | `String!`                                       | Address of the token seller.                     |
| `buyer`       | `String!`                                       | Address of the token buyer.                      |
| `payment`     | [`PaymentInfoModel!`](#type-paymentinfomodel)   | Payment details for the purchase.                |
| `orderbook`   | [`OrderbookType!`](#type-orderbooktype)         | Type of orderbook where the token was purchased. |

### `DSKeyModel` <a href="#type-dskeymodel" id="type-dskeymodel"></a>

DNSSEC DS Key information.

| Field        | Type      | Description         |
| ------------ | --------- | ------------------- |
| `keyTag`     | `Int!`    | DS Key Tag.         |
| `algorithm`  | `Int!`    | DS Key Algorithm.   |
| `digest`     | `String!` | DS Key Digest.      |
| `digestType` | `Int!`    | DS Key Digest Type. |

### `NameModel` <a href="#type-namemodel" id="type-namemodel"></a>

Tokenized name information.

| Field          | Type                                           | Description                                                    |
| -------------- | ---------------------------------------------- | -------------------------------------------------------------- |
| `name`         | `ID!`                                          | Name (domain).                                                 |
| `expiresAt`    | `DateTime!`                                    | Expiration date of the name.                                   |
| `tokenizedAt`  | `DateTime!`                                    | Date and time when the name was tokenized.                     |
| `eoi`          | `Boolean!`                                     | Whether the name is an expression of interest (EOI).           |
| `registrar`    | [`RegistrarModel!`](#type-registrarmodel)      | Registrar associated with the name.                            |
| `nameservers`  | [`[NameServerModel!]!`](#type-nameservermodel) | List of nameservers for the name.                              |
| `dsKeys`       | [`[DSKeyModel!]`](#type-dskeymodel)            | DNSSEC DS Keys for the name.                                   |
| `transferLock` | `Boolean`                                      | Whether transfer lock is enabled for the name ownership token. |
| `claimedBy`    | `AddressCAIP10`                                | Wallet address that claimed the name.                          |
| `tokens`       | [`[TokenModel!]`](#type-tokenmodel)            | Tokens associated with the name.                               |
| `activities`   | [`[NameActivity!]`](#type-nameactivity)        | Activities associated with the name.                           |

### `NameClaimedActivity` <a href="#type-nameclaimedactivity" id="type-nameclaimedactivity"></a>

Activity representing a name claim.

| Field       | Type                                          | Description                                    |
| ----------- | --------------------------------------------- | ---------------------------------------------- |
| `type`      | [`NameActivityType!`](#type-nameactivitytype) | Type of name activity.                         |
| `txHash`    | `String`                                      | Transaction hash associated with the activity. |
| `sld`       | `String!`                                     | Second-level domain (SLD) name.                |
| `tld`       | `String!`                                     | Top-level domain (TLD) name.                   |
| `createdAt` | `DateTime!`                                   | Date and time when the activity was created.   |
| `claimedBy` | `String!`                                     | Wallet address that claimed the name.          |

### `NameRenewedActivity` <a href="#type-namerenewedactivity" id="type-namerenewedactivity"></a>

Activity representing a name renewal.

| Field       | Type                                          | Description                                    |
| ----------- | --------------------------------------------- | ---------------------------------------------- |
| `type`      | [`NameActivityType!`](#type-nameactivitytype) | Type of name activity.                         |
| `txHash`    | `String`                                      | Transaction hash associated with the activity. |
| `sld`       | `String!`                                     | Second-level domain (SLD) name.                |
| `tld`       | `String!`                                     | Top-level domain (TLD) name.                   |
| `createdAt` | `DateTime!`                                   | Date and time when the activity was created.   |
| `expiresAt` | `DateTime!`                                   | Expiration date of the renewed name.           |

### `NameDetokenizedActivity` <a href="#type-namedetokenizedactivity" id="type-namedetokenizedactivity"></a>

Activity representing a name detokenization.

| Field       | Type                                          | Description                                    |
| ----------- | --------------------------------------------- | ---------------------------------------------- |
| `type`      | [`NameActivityType!`](#type-nameactivitytype) | Type of name activity.                         |
| `txHash`    | `String`                                      | Transaction hash associated with the activity. |
| `sld`       | `String!`                                     | Second-level domain (SLD) name.                |
| `tld`       | `String!`                                     | Top-level domain (TLD) name.                   |
| `createdAt` | `DateTime!`                                   | Date and time when the activity was created.   |
| `networkId` | `String!`                                     | Network ID in CAIP-2 format.                   |

### `NameTokenizedActivity` <a href="#type-nametokenizedactivity" id="type-nametokenizedactivity"></a>

Activity representing a name tokenization.

| Field       | Type                                          | Description                                    |
| ----------- | --------------------------------------------- | ---------------------------------------------- |
| `type`      | [`NameActivityType!`](#type-nameactivitytype) | Type of name activity.                         |
| `txHash`    | `String`                                      | Transaction hash associated with the activity. |
| `sld`       | `String!`                                     | Second-level domain (SLD) name.                |
| `tld`       | `String!`                                     | Top-level domain (TLD) name.                   |
| `createdAt` | `DateTime!`                                   | Date and time when the activity was created.   |
| `networkId` | `String!`                                     | Network ID in CAIP-2 format.                   |

### `NameListingModel` <a href="#type-namelistingmodel" id="type-namelistingmodel"></a>

Secondary sale listing for a tokenized name, including name and registrar info.

| Field            | Type                                      | Description                                      |
| ---------------- | ----------------------------------------- | ------------------------------------------------ |
| `id`             | `ID!`                                     | Listing ID.                                      |
| `externalId`     | `String!`                                 | External order ID.                               |
| `price`          | `BigInt!`                                 | Listing price.                                   |
| `offererAddress` | `AddressCAIP10!`                          | Offerer address in CAIP-10 format.               |
| `orderbook`      | [`OrderbookType!`](#type-orderbooktype)   | Orderbook type.                                  |
| `currency`       | [`CurrencyModel!`](#type-currencymodel)   | Currency used for the listing.                   |
| `expiresAt`      | `DateTime!`                               | Expiration date of the listing.                  |
| `createdAt`      | `DateTime!`                               | Date and time when the listing was created.      |
| `updatedAt`      | `DateTime!`                               | Date and time when the listing was last updated. |
| `name`           | `String!`                                 | Name (domain) associated with the listing.       |
| `nameExpiresAt`  | `DateTime!`                               | Expiration date of the name.                     |
| `registrar`      | [`RegistrarModel!`](#type-registrarmodel) | Registrar associated with the name.              |
| `tokenId`        | `String!`                                 | Token ID associated with the listing.            |
| `tokenAddress`   | `String!`                                 | Token contract address.                          |
| `chain`          | [`ChainModel!`](#type-chainmodel)         | Blockchain network information.                  |

### `NameOfferModel` <a href="#type-nameoffermodel" id="type-nameoffermodel"></a>

Offer for a tokenized name, including name and registrar info.

| Field            | Type                                      | Description                               |
| ---------------- | ----------------------------------------- | ----------------------------------------- |
| `id`             | `ID!`                                     | Offer ID.                                 |
| `externalId`     | `String!`                                 | External offer ID.                        |
| `price`          | `BigInt!`                                 | Offer price.                              |
| `offererAddress` | `AddressCAIP10!`                          | Offerer address in CAIP-10 format.        |
| `orderbook`      | [`OrderbookType!`](#type-orderbooktype)   | Orderbook type.                           |
| `currency`       | [`CurrencyModel!`](#type-currencymodel)   | Currency used for the offer.              |
| `expiresAt`      | `DateTime!`                               | Expiration date of the offer.             |
| `createdAt`      | `DateTime!`                               | Date and time when the offer was created. |
| `name`           | `String!`                                 | Name (domain) associated with the offer.  |
| `nameExpiresAt`  | `DateTime!`                               | Expiration date of the name.              |
| `registrar`      | [`RegistrarModel!`](#type-registrarmodel) | Registrar associated with the name.       |
| `tokenId`        | `String!`                                 | Token ID associated with the offer.       |
| `tokenAddress`   | `String!`                                 | Token contract address.                   |
| `chain`          | [`ChainModel!`](#type-chainmodel)         | Blockchain network information.           |

### `NameStatisticsModel` <a href="#type-namestatisticsmodel" id="type-namestatisticsmodel"></a>

Statistics for a specific tokenized name.

| Field             | Type                             | Description                                   |
| ----------------- | -------------------------------- | --------------------------------------------- |
| `name`            | `String!`                        | Name (domain).                                |
| `highestOffer`    | [`OfferModel`](#type-offermodel) | Highest offer for the name.                   |
| `activeOffers`    | `Int!`                           | Number of active offers for the name.         |
| `offersLast3Days` | `Int!`                           | Number of offers received in the last 3 days. |

### `ProofOfContactsVoucherModel` <a href="#type-proofofcontactsvouchermodel" id="type-proofofcontactsvouchermodel"></a>

Proof of contacts voucher for registrant contact verification.

| Field              | Type      | Description                                                            |
| ------------------ | --------- | ---------------------------------------------------------------------- |
| `registrantHandle` | `String!` | Registrant handle.                                                     |
| `nonce`            | `String!` | Nonce for the voucher.                                                 |
| `publicKey`        | `String!` | Registrar Public key that was used for contact information encryption. |
| `proofSource`      | `Int!`    | Proof source type.                                                     |
| `expiresAt`        | `Float!`  | Expiration timestamp for the voucher.                                  |

### `ProofOfContactsVoucherResponseModel` <a href="#type-proofofcontactsvoucherresponsemodel" id="type-proofofcontactsvoucherresponsemodel"></a>

Response containing proof of contacts voucher and its signature.

| Field                    | Type                                                                | Description                |
| ------------------------ | ------------------------------------------------------------------- | -------------------------- |
| `proofOfContactsVoucher` | [`ProofOfContactsVoucherModel!`](#type-proofofcontactsvouchermodel) | Proof of contacts voucher. |
| `signature`              | `String!`                                                           | Signature for the voucher. |

### `PaginatedNamesResponse` <a href="#type-paginatednamesresponse" id="type-paginatednamesresponse"></a>

Paginated response for querying tokenized names. Contains a list of NameModel items and pagination metadata.

| Field             | Type                               | Description                               |
| ----------------- | ---------------------------------- | ----------------------------------------- |
| `items`           | [`[NameModel!]!`](#type-namemodel) | List of items for the current page.       |
| `totalCount`      | `Int!`                             | Total number of items matching the query. |
| `pageSize`        | `Int!`                             | Number of items per page.                 |
| `currentPage`     | `Int!`                             | Current page number (1-based).            |
| `totalPages`      | `Int!`                             | Total number of pages available.          |
| `hasPreviousPage` | `Boolean!`                         | Indicates if there is a previous page.    |
| `hasNextPage`     | `Boolean!`                         | Indicates if there is a next page.        |

### `PaginatedTokensResponse` <a href="#type-paginatedtokensresponse" id="type-paginatedtokensresponse"></a>

Paginated response for querying tokenized name ownership tokens. Contains a list of TokenModel items and pagination metadata.

| Field             | Type                                 | Description                               |
| ----------------- | ------------------------------------ | ----------------------------------------- |
| `items`           | [`[TokenModel!]!`](#type-tokenmodel) | List of items for the current page.       |
| `totalCount`      | `Int!`                               | Total number of items matching the query. |
| `pageSize`        | `Int!`                               | Number of items per page.                 |
| `currentPage`     | `Int!`                               | Current page number (1-based).            |
| `totalPages`      | `Int!`                               | Total number of pages available.          |
| `hasPreviousPage` | `Boolean!`                           | Indicates if there is a previous page.    |
| `hasNextPage`     | `Boolean!`                           | Indicates if there is a next page.        |

### `PaginatedTokenActivitiesResponse` <a href="#type-paginatedtokenactivitiesresponse" id="type-paginatedtokenactivitiesresponse"></a>

Paginated response for querying token activities. Contains a list of TokenActivity items and pagination metadata.

| Field             | Type                                       | Description                               |
| ----------------- | ------------------------------------------ | ----------------------------------------- |
| `items`           | [`[TokenActivity!]!`](#type-tokenactivity) | List of items for the current page.       |
| `totalCount`      | `Int!`                                     | Total number of items matching the query. |
| `pageSize`        | `Int!`                                     | Number of items per page.                 |
| `currentPage`     | `Int!`                                     | Current page number (1-based).            |
| `totalPages`      | `Int!`                                     | Total number of pages available.          |
| `hasPreviousPage` | `Boolean!`                                 | Indicates if there is a previous page.    |
| `hasNextPage`     | `Boolean!`                                 | Indicates if there is a next page.        |

### `PaginatedNameActivitiesResponse` <a href="#type-paginatednameactivitiesresponse" id="type-paginatednameactivitiesresponse"></a>

Paginated response for querying name activities. Contains a list of NameActivity items and pagination metadata.

| Field             | Type                                     | Description                               |
| ----------------- | ---------------------------------------- | ----------------------------------------- |
| `items`           | [`[NameActivity!]!`](#type-nameactivity) | List of items for the current page.       |
| `totalCount`      | `Int!`                                   | Total number of items matching the query. |
| `pageSize`        | `Int!`                                   | Number of items per page.                 |
| `currentPage`     | `Int!`                                   | Current page number (1-based).            |
| `totalPages`      | `Int!`                                   | Total number of pages available.          |
| `hasPreviousPage` | `Boolean!`                               | Indicates if there is a previous page.    |
| `hasNextPage`     | `Boolean!`                               | Indicates if there is a next page.        |

### `PaginatedNameOffersResponse` <a href="#type-paginatednameoffersresponse" id="type-paginatednameoffersresponse"></a>

Paginated response for querying offers for tokenized names. Contains a list of NameOfferModel items and pagination metadata.

| Field             | Type                                         | Description                               |
| ----------------- | -------------------------------------------- | ----------------------------------------- |
| `items`           | [`[NameOfferModel!]!`](#type-nameoffermodel) | List of items for the current page.       |
| `totalCount`      | `Int!`                                       | Total number of items matching the query. |
| `pageSize`        | `Int!`                                       | Number of items per page.                 |
| `currentPage`     | `Int!`                                       | Current page number (1-based).            |
| `totalPages`      | `Int!`                                       | Total number of pages available.          |
| `hasPreviousPage` | `Boolean!`                                   | Indicates if there is a previous page.    |
| `hasNextPage`     | `Boolean!`                                   | Indicates if there is a next page.        |

### `PaginatedNameListingsResponse` <a href="#type-paginatednamelistingsresponse" id="type-paginatednamelistingsresponse"></a>

Paginated response for querying listings for tokenized names. Contains a list of NameListingModel items and pagination metadata.

| Field             | Type                                             | Description                               |
| ----------------- | ------------------------------------------------ | ----------------------------------------- |
| `items`           | [`[NameListingModel!]!`](#type-namelistingmodel) | List of items for the current page.       |
| `totalCount`      | `Int!`                                           | Total number of items matching the query. |
| `pageSize`        | `Int!`                                           | Number of items per page.                 |
| `currentPage`     | `Int!`                                           | Current page number (1-based).            |
| `totalPages`      | `Int!`                                           | Total number of pages available.          |
| `hasPreviousPage` | `Boolean!`                                       | Indicates if there is a previous page.    |
| `hasNextPage`     | `Boolean!`                                       | Indicates if there is a next page.        |

## Unions

### `TokenActivity` <a href="#type-tokenactivity" id="type-tokenactivity"></a>

**Possible types:** [`TokenMintedActivity`](#type-tokenmintedactivity), [`TokenTransferredActivity`](#type-tokentransferredactivity), [`TokenListedActivity`](#type-tokenlistedactivity), [`TokenOfferReceivedActivity`](#type-tokenofferreceivedactivity), [`TokenListingCancelledActivity`](#type-tokenlistingcancelledactivity), [`TokenOfferCancelledActivity`](#type-tokenoffercancelledactivity), [`TokenPurchasedActivity`](#type-tokenpurchasedactivity)

### `NameActivity` <a href="#type-nameactivity" id="type-nameactivity"></a>

Union type for different name activities.

**Possible types:** [`NameClaimedActivity`](#type-nameclaimedactivity), [`NameRenewedActivity`](#type-namerenewedactivity), [`NameDetokenizedActivity`](#type-namedetokenizedactivity), [`NameTokenizedActivity`](#type-nametokenizedactivity)

## Input Types

### `TokenMetadataGenerationRequestInput` <a href="#type-tokenmetadatagenerationrequestinput" id="type-tokenmetadatagenerationrequestinput"></a>

Input for generating token metadata, including name, network, type, and validity period.

| Field       | Type                            | Description                                        |
| ----------- | ------------------------------- | -------------------------------------------------- |
| `name`      | `String!`                       | Name (domain) for which to generate metadata.      |
| `networkId` | `String!`                       | Network ID in CAIP-2 format.                       |
| `type`      | [`TokenType!`](#type-tokentype) | Type of token to generate metadata for.            |
| `startsAt`  | `DateTime`                      | Optional start date for the token validity period. |
| `expiresAt` | `DateTime!`                     | Expiration date for the token.                     |

### `RegistrantContactInput` <a href="#type-registrantcontactinput" id="type-registrantcontactinput"></a>

Registrant contact information for domain registration.

| Field          | Type      | Description                                          |
| -------------- | --------- | ---------------------------------------------------- |
| `name`         | `String!` | Full name of the registrant.                         |
| `organization` | `String`  | Organization name of the registrant (optional).      |
| `email`        | `String!` | Email address of the registrant.                     |
| `phone`        | `String!` | Phone number of the registrant.                      |
| `fax`          | `String`  | Fax number of the registrant (optional).             |
| `street`       | `String!` | Street address of the registrant.                    |
| `city`         | `String!` | City of the registrant.                              |
| `state`        | `String!` | State or province of the registrant.                 |
| `postalCode`   | `String!` | Postal code of the registrant.                       |
| `countryCode`  | `String!` | Country code of the registrant (ISO 3166-1 alpha-2). |

## Enums

### `CommandType` <a href="#type-commandtype" id="type-commandtype"></a>

Command Type

| Value                           | Description                                                             |
| ------------------------------- | ----------------------------------------------------------------------- |
| `TOKENIZE`                      | Tokenize a domain name.                                                 |
| `EOI_CLAIM`                     | (Deprecated) Transfer EOI name from an escrow.                          |
| `APPROVE_TOKENIZATION`          | Approve a tokenization request.                                         |
| `REJECT_TOKENIZATION`           | Reject a tokenization request.                                          |
| `APPROVE_CLAIM_REQUEST`         | Approve a claim request for a domain.                                   |
| `REJECT_CLAIM_REQUEST`          | Reject a claim request for a domain.                                    |
| `RENEW`                         | Renew a domain name.                                                    |
| `UPDATE`                        | Update domain (both nameservers and DNSSEC DS keys).                    |
| `UPDATE_NAMESERVERS`            | Update nameservers for a domain.                                        |
| `UPDATE_DS_KEYS`                | Update DNSSEC DS keys for a domain.                                     |
| `DETOKENIZE`                    | Detokenize a domain name. Checks if current owner has claimed a domain. |
| `DELETE`                        | Delete a domain or token (only for expired domains).                    |
| `COMPLIANCE_LOCK_STATUS_CHANGE` | Change compliance lock status for an ownership token.                   |
| `COMPLIANCE_DETOKENIZE`         | Detokenize a domain due to compliance reasons.                          |
| `UPDATE_METADATA`               | Update metadata for a token.                                            |
| `SET_REVERSE_MAPPING`           | Set reverse mapping for an address.                                     |
| `VOUCHER_PAYMENT`               | Process a voucher payment.                                              |
| `REQUEST_TOKENIZATION`          | User-initiated request to tokenize a domain.                            |
| `TRANSFER_HOOK`                 | Transfer hook event.                                                    |
| `REQUEST_CLAIM`                 | User-initiated request to claim a domain.                               |
| `REQUEST_DETOKENIZATION`        | User-initiated request to detokenize a domain.                          |
| `REQUEST_BRIDGE`                | User-initiated request to bridge a token.                               |
| `UNKNOWN`                       | Unknown or unsupported command type.                                    |

### `CommandStatus` <a href="#type-commandstatus" id="type-commandstatus"></a>

Command Status

| Value                 | Description                                          |
| --------------------- | ---------------------------------------------------- |
| `PENDING`             | Command is pending.                                  |
| `FINALIZING`          | Command is finalizing                                |
| `SUCCEEDED`           | Command has been cancelled.                          |
| `FAILED`              | Command has failed.                                  |
| `PARTIALLY_SUCCEEDED` | Command partially succeeded. Used for bulk commands. |

### `CommandSource` <a href="#type-commandsource" id="type-commandsource"></a>

Command Source

| Value   | Description                                           |
| ------- | ----------------------------------------------------- |
| `RELAY` | Command initiated by the registrar (using Relay API). |
| `USER`  | Command initiated by the user (e.g. Bridge or Claim). |

### `CommandFailureReason` <a href="#type-commandfailurereason" id="type-commandfailurereason"></a>

Command Failure Reason

| Value                | Description                                                               |
| -------------------- | ------------------------------------------------------------------------- |
| `INTERNAL_ERROR`     | Internal error occurred during command execution. Please contact support. |
| `TRANSACTION_FAILED` | Transaction failed during command execution.                              |

### `OrderbookType` <a href="#type-orderbooktype" id="type-orderbooktype"></a>

Orderbook Type

| Value     | Description               |
| --------- | ------------------------- |
| `DOMA`    | Doma orderbook (primary). |
| `OPENSEA` | OpenSea orderbook.        |

### `TokenType` <a href="#type-tokentype" id="type-tokentype"></a>

Token Type

| Value       | Description                         |
| ----------- | ----------------------------------- |
| `OWNERSHIP` | Ownership token.                    |
| `SYNTHETIC` | Synthetic token. Not supported yet. |

### `TokenActivityType` <a href="#type-tokenactivitytype" id="type-tokenactivitytype"></a>

Token Activity Type

| Value               | Description                                  |
| ------------------- | -------------------------------------------- |
| `MINTED`            | Token was minted.                            |
| `TRANSFERRED`       | Token was transferred.                       |
| `LISTED`            | Token was listed for sale in the marketplace |
| `OFFER_RECEIVED`    | An offer was received for the token          |
| `LISTING_CANCELLED` | A listing for the token was cancelled        |
| `OFFER_CANCELLED`   | An offer for the token was cancelled         |
| `PURCHASED`         | Token was purchased in the marketplace       |

### `NameActivityType` <a href="#type-nameactivitytype" id="type-nameactivitytype"></a>

Name Activity Type

| Value         | Description                           |
| ------------- | ------------------------------------- |
| `TOKENIZED`   | Name was tokenized.                   |
| `CLAIMED`     | Name was claimed by a wallet address. |
| `RENEWED`     | Name was renewed.                     |
| `DETOKENIZED` | Name was detokenized.                 |

### `NamesQueryClaimStatus` <a href="#type-namesqueryclaimstatus" id="type-namesqueryclaimstatus"></a>

Names Claim Status

| Value       | Description                            |
| ----------- | -------------------------------------- |
| `CLAIMED`   | Name has been claimed.                 |
| `UNCLAIMED` | Name has not been claimed.             |
| `ALL`       | All names, regardless of claim status. |

### `SortOrderType` <a href="#type-sortordertype" id="type-sortordertype"></a>

Sort Order Type

| Value  | Description       |
| ------ | ----------------- |
| `DESC` | Descending order. |
| `ASC`  | Ascending order.  |

### `OfferStatus` <a href="#type-offerstatus" id="type-offerstatus"></a>

Offer Status Filter

| Value     | Description                       |
| --------- | --------------------------------- |
| `ACTIVE`  | Offer is currently active.        |
| `EXPIRED` | Offer has expired.                |
| `All`     | All offers, regardless of status. |


# Poll API

Poll API provides a stream of Doma Protocol events. These events could be used to build your own representation of Doma protocol state, analytics, or any kind of processing.

API works using Poll -> Acknowledge system. It means that to receive new events, older events should be acknowledged. Sample integration could look like this:

1. Call [Poll API](#get-v1-poll) to get new events. Optional `limit` and `eventTypes` could be specified.
2. Process events (store in database, send to message queue, etc.).
3. Call [Poll Ack API](#post-v1-poll-ack-lasteventid) to acknowledge last received event (you can use `lastId` from response). This would acknowledge all of the events from polled batch.

Tips:

* To process events one-by-one, specify `limit=1` in Poll API call.
* To reprocess already received events (e.g. if new event type is added), [Poll Reset API](#post-v1-poll-reset-eventid) can be used to rewind polling cursor to a lower id. To reset cursor to the beginning, `eventId` should be set to `0`.
* Each returned event has a `uniqueId` field, that can be used as an idempotency key for events processing.

## Poll for new Doma Protocol events

> Returns blockchain events that have occurred since the last acknowledged event.

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/poll":{"get":{"description":"Returns blockchain events that have occurred since the last acknowledged event.","operationId":"PollApiController_events","parameters":[{"name":"eventTypes","required":false,"in":"query","description":"Filter events by type. Can be provided multiple times to filter by multiple types.","schema":{"type":"array","items":{"type":"string","enum":["NAME_TOKENIZATION_REQUESTED","NAME_TOKENIZATION_REJECTED","NAME_TOKENIZED","NAME_UPDATED","NAME_RENEWED","NAME_CLAIMED","NAME_CLAIM_REQUESTED","NAME_CLAIM_REJECTED","NAME_CLAIM_APPROVED","NAME_DETOKENIZED","NAME_TOKEN_MINTED","NAME_TOKEN_TRANSFERRED","NAME_TOKEN_RENEWED","NAME_TOKEN_BURNED","NAME_TOKEN_APPROVED_FOR_ALL","NAME_TOKEN_TRANSFER_APPROVED","NAME_TOKEN_TRANSFER_APPROVAL_REVOKED","NAME_TOKEN_LOCK_STATUS_CHANGED","PAYMENT_FULFILLED","NAME_TOKEN_LISTED","NAME_TOKEN_OFFER_RECEIVED","NAME_TOKEN_LISTING_CANCELLED","NAME_TOKEN_OFFER_CANCELLED","NAME_TOKEN_PURCHASED","COMMAND_CREATED","COMMAND_SUCCEEDED","COMMAND_FAILED","COMMAND_UPDATED"]}}},{"name":"limit","required":false,"in":"query","description":"Maximum number of events to return in a single response page.","schema":{"minimum":1}},{"name":"finalizedOnly","required":false,"in":"query","description":"Whether to return only finalized events.","schema":{"default":true,"type":"boolean"}}],"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"events":{"description":"List of events.","type":"array","items":{"type":"object","properties":{"id":{"type":"number","description":"Unique event id."},"name":{"type":"string","description":"Associated name. Returned only for name-specific events."},"tokenId":{"type":"string","description":"Associated name token id. Returned only for token-specific events."},"type":{"description":"Event type.","allOf":[{"type":"string","enum":["NAME_TOKENIZATION_REQUESTED","NAME_TOKENIZATION_REJECTED","NAME_TOKENIZED","NAME_UPDATED","NAME_RENEWED","NAME_CLAIMED","NAME_CLAIM_REQUESTED","NAME_CLAIM_REJECTED","NAME_CLAIM_APPROVED","NAME_DETOKENIZED","NAME_TOKEN_MINTED","NAME_TOKEN_TRANSFERRED","NAME_TOKEN_RENEWED","NAME_TOKEN_BURNED","NAME_TOKEN_APPROVED_FOR_ALL","NAME_TOKEN_TRANSFER_APPROVED","NAME_TOKEN_TRANSFER_APPROVAL_REVOKED","NAME_TOKEN_LOCK_STATUS_CHANGED","PAYMENT_FULFILLED","NAME_TOKEN_LISTED","NAME_TOKEN_OFFER_RECEIVED","NAME_TOKEN_LISTING_CANCELLED","NAME_TOKEN_OFFER_CANCELLED","NAME_TOKEN_PURCHASED","COMMAND_CREATED","COMMAND_SUCCEEDED","COMMAND_FAILED","COMMAND_UPDATED"]}]},"uniqueId":{"type":"string","description":"Globally unique event id. Generated from a public on-chain data. Could be used to track same events across different systems."},"relayId":{"type":"string","description":"Relay ID that was used to submit a transaction that triggered this event. Will only be present for events triggered by the Relay API."},"eventData":{"description":"Event-specific data.","oneOf":[{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address"},"tokenId":{"type":"string","description":"Token ID"},"type":{"description":"Blockchain event type","allOf":[{"type":"string","enum":["NAME_TOKEN_MINTED"]}]},"owner":{"type":"string","description":"Token owner."},"name":{"type":"string","description":"Associated name."},"expiresAt":{"type":"string","description":"Expiration date. ISO8601 format.","format":"date-time"},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."}},"required":["networkId","finalized","blockNumber","tokenAddress","tokenId","type","owner","name","expiresAt"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address"},"tokenId":{"type":"string","description":"Token ID"},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKEN_BURNED"]}]},"owner":{"type":"string","description":"Owner."}},"required":["networkId","finalized","blockNumber","tokenAddress","tokenId","type","owner"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address"},"tokenId":{"type":"string","description":"Token ID"},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKEN_TRANSFERRED"]}]},"from":{"type":"string","description":"Sender."},"to":{"type":"string","description":"Recipient."}},"required":["networkId","finalized","blockNumber","tokenAddress","tokenId","type","from","to"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKEN_APPROVED_FOR_ALL"]}]},"owner":{"type":"string","description":"Token owner."},"operator":{"type":"string","description":"Approved operator address."},"approved":{"type":"boolean","description":"Approval status."}},"required":["networkId","finalized","blockNumber","tokenAddress","type","owner","operator","approved"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address"},"tokenId":{"type":"string","description":"Token ID"},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKEN_LOCK_STATUS_CHANGED"]}]},"isTransferLocked":{"type":"boolean","description":"Whether the transfer is locked for a given token."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."}},"required":["networkId","finalized","blockNumber","tokenAddress","tokenId","type","isTransferLocked"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["PAYMENT_FULFILLED"]}]},"paymentContract":{"type":"string","description":"Payment contract address."},"buyer":{"type":"string","description":"Buyer."},"amount":{"type":"string","description":"Amount paid."},"tokenAddress":{"type":"string","description":"Address of the token used for payment."},"paymentId":{"type":"string","description":"Payment ID."},"immediateMint":{"type":"boolean","description":"True if it should be minted immediately."}},"required":["networkId","finalized","blockNumber","type","paymentContract","buyer","amount"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address"},"tokenId":{"type":"string","description":"Token ID"},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKEN_TRANSFER_APPROVED"]}]},"operator":{"type":"string","description":"Approved operator address."},"approvalId":{"type":"number","description":"Approval ID."}},"required":["networkId","finalized","blockNumber","tokenAddress","tokenId","type","operator","approvalId"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address"},"tokenId":{"type":"string","description":"Token ID"},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKEN_TRANSFER_APPROVAL_REVOKED"]}]},"operator":{"type":"string","description":"Approved operator address."}},"required":["networkId","finalized","blockNumber","tokenAddress","tokenId","type","operator"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"tokenAddress":{"type":"string","description":"NFT contract address"},"tokenId":{"type":"string","description":"Token ID"},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKEN_RENEWED"]}]},"expiresAt":{"type":"string","description":"Expiration date. ISO8601 format.","format":"date-time"},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."}},"required":["networkId","finalized","blockNumber","tokenAddress","tokenId","type","expiresAt"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKENIZED"]}]},"expiresAt":{"type":"string","description":"Expiration date. ISO8601 format.","format":"date-time"},"nameservers":{"description":"List of nameserver.","type":"array","items":{"type":"string"}},"dsKeys":{"description":"List of DS Keys.","type":"array","items":{"type":"object","properties":{"keyTag":{"type":"number","description":"DS Key Tag."},"algorithm":{"type":"number","description":"DS Key Algorithm."},"digestType":{"type":"number","description":"DS Key Digest Type."},"digest":{"type":"string","description":"DS Key Digest."}},"required":["keyTag","algorithm","digestType","digest"]}},"claimedBy":{"type":"string","description":"Current wallet address that claimed the name. CAIP-10 format."}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","type","expiresAt","nameservers","dsKeys","claimedBy"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_UPDATED"]}]},"nameservers":{"description":"List of nameservers.","type":"array","items":{"type":"string"}},"dsKeys":{"description":"List of DS Keys.","type":"array","items":{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/9/properties/dsKeys/items/properties"},"required":["keyTag","algorithm","digestType","digest"]}}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","type","nameservers","dsKeys"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_RENEWED"]}]},"expiresAt":{"type":"string","description":"Expiration date. ISO8601 format.","format":"date-time"}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","type","expiresAt"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"claimedBy":{"type":"string","description":"Wallet address that was used for claim. CAIP-10 format."},"proofSource":{"description":"Indicates the source of contacts information. \"registrantHandle\" is used as a unique identifier within this source. Following values are possible: \n0 - NONE. No contacts provided. Only used for EOIs. \n1 - REGISTRAR. Registrar has approved claim, and holds the contact information. \"registrantHandle\" holds internal registrar-supplied identifier. \n2 - DOMA. Doma has approved claim, and holds the contact information. \"registrantHandle\" holds contacts identifier in Doma API, that should be used with /registrant/{handle} API to obtain encrypted contact information.","allOf":[{"type":"number","enum":[0,1,2]}]},"registrantHandle":{"type":"string","description":"Unique identifier that can be used to obtain contact information."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_CLAIMED"]}]}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","claimedBy","proofSource","registrantHandle","type"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_DETOKENIZED"]}]}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","type"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKENIZATION_REQUESTED"]}]},"ownershipTokenChainId":{"type":"string","description":"CAIP-2 chain Id on which tokenization was requested"},"ownershipTokenOwnerAddress":{"type":"string","description":"Owner address on a target chain."}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","type","ownershipTokenChainId","ownershipTokenOwnerAddress"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_TOKENIZATION_REJECTED"]}]}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","type"]},{"type":"object","properties":{"relayId":{"type":"string","description":"Associated relay id, that was used to crate this command."},"transactions":{"description":"List of transactions associated with the command event.","type":"array","items":{"type":"object","properties":{"type":{"description":"The type of the blockchain transaction command.","allOf":[{"type":"string","enum":["RELAY","CLAIM","UPDATE_METADATA","SET_REVERSE_MAPPING","SUBMIT_CROSS_CHAIN_MESSAGE"]}]},"status":{"description":"The current status of the blockchain transaction.","allOf":[{"type":"string","enum":["PENDING","SUCCEEDED","FAILED","TIMED_OUT","RETRY_LIMIT_EXCEEDED"]}]},"chainId":{"type":"string","description":"The identifier of the blockchain network where the transaction is executed."},"hash":{"type":"string","description":"The hash of the blockchain transaction."},"signer":{"type":"object","description":"The signer of the transaction, or null if no signer is present."},"gasPrice":{"type":"object","description":"The gas price of the transaction, or null if not available."},"gasUsed":{"type":"object","description":"The gas used by the transaction, or null if not available."}},"required":["type","status","chainId","hash"]}},"failureData":{"description":"Failure data for a failed command. Only present for failed commands. Contains information about the error that caused the command to fail.","nullable":true,"allOf":[{"type":"object","properties":{"chainId":{"type":"string","description":"Chain ID of the blockchain transaction (CAIP-2 format)."},"address":{"type":"object","description":"Address of the contract that failed.","nullable":true},"methodName":{"type":"object","description":"Name of the method that failed.","nullable":true},"methodArgs":{"type":"object","description":"Arguments of the method that failed.","nullable":true},"error":{"description":"Error that caused the command to fail.","nullable":true,"allOf":[{"type":"object","properties":{"name":{"type":"string","description":"Error name."},"args":{"type":"string","description":"Error arguments."},"signature":{"type":"string","description":"Error signature."},"selector":{"type":"string","description":"Error selector."}},"required":["name","args","signature","selector"]}]},"rawError":{"type":"string","description":"Raw error that caused the command to fail."}},"required":["chainId","address","methodName","methodArgs","error","rawError"]}]},"type":{"description":"Command event type","allOf":[{"type":"string","enum":["COMMAND_CREATED"]}]}},"required":["relayId","transactions","failureData","type"]},{"type":"object","properties":{"relayId":{"type":"string","description":"Associated relay id, that was used to crate this command."},"transactions":{"description":"List of transactions associated with the command event.","type":"array","items":{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/16/properties/transactions/items/properties"},"required":["type","status","chainId","hash"]}},"failureData":{"description":"Failure data for a failed command. Only present for failed commands. Contains information about the error that caused the command to fail.","nullable":true,"allOf":[{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/16/properties/failureData/allOf/0/properties"},"required":["chainId","address","methodName","methodArgs","error","rawError"]}]},"type":{"description":"Command event type","allOf":[{"type":"string","enum":["COMMAND_SUCCEEDED"]}]}},"required":["relayId","transactions","failureData","type"]},{"type":"object","properties":{"relayId":{"type":"string","description":"Associated relay id, that was used to crate this command."},"transactions":{"description":"List of transactions associated with the command event.","type":"array","items":{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/16/properties/transactions/items/properties"},"required":["type","status","chainId","hash"]}},"failureData":{"description":"Failure data for a failed command. Only present for failed commands. Contains information about the error that caused the command to fail.","nullable":true,"allOf":[{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/16/properties/failureData/allOf/0/properties"},"required":["chainId","address","methodName","methodArgs","error","rawError"]}]},"type":{"description":"Command event type","allOf":[{"type":"string","enum":["COMMAND_FAILED"]}]}},"required":["relayId","transactions","failureData","type"]},{"type":"object","properties":{"relayId":{"type":"string","description":"Associated relay id, that was used to crate this command."},"transactions":{"description":"List of transactions associated with the command event.","type":"array","items":{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/16/properties/transactions/items/properties"},"required":["type","status","chainId","hash"]}},"failureData":{"description":"Failure data for a failed command. Only present for failed commands. Contains information about the error that caused the command to fail.","nullable":true,"allOf":[{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/16/properties/failureData/allOf/0/properties"},"required":["chainId","address","methodName","methodArgs","error","rawError"]}]},"type":{"description":"Command event type","allOf":[{"type":"string","enum":["COMMAND_UPDATED"]}]}},"required":["relayId","transactions","failureData","type"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"claimedBy":{"type":"string","description":"Wallet address that was used for claim. CAIP-10 format."},"proofSource":{"description":"Indicates the source of contacts information. \"registrantHandle\" is used as a unique identifier within this source. Following values are possible: \n0 - NONE. No contacts provided. Only used for EOIs. \n1 - REGISTRAR. Registrar has approved claim, and holds the contact information. \"registrantHandle\" holds internal registrar-supplied identifier. \n2 - DOMA. Doma has approved claim, and holds the contact information. \"registrantHandle\" holds contacts identifier in Doma API, that should be used with /registrant/{handle} API to obtain encrypted contact information.","allOf":[{"type":"number","enum":[0,1,2]}]},"registrantHandle":{"type":"string","description":"Unique identifier that can be used to obtain contact information."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_CLAIM_REQUESTED"]}]}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","claimedBy","proofSource","registrantHandle","type"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"claimedBy":{"type":"string","description":"Wallet address that was used for claim. CAIP-10 format."},"proofSource":{"description":"Indicates the source of contacts information. \"registrantHandle\" is used as a unique identifier within this source. Following values are possible: \n0 - NONE. No contacts provided. Only used for EOIs. \n1 - REGISTRAR. Registrar has approved claim, and holds the contact information. \"registrantHandle\" holds internal registrar-supplied identifier. \n2 - DOMA. Doma has approved claim, and holds the contact information. \"registrantHandle\" holds contacts identifier in Doma API, that should be used with /registrant/{handle} API to obtain encrypted contact information.","allOf":[{"type":"number","enum":[0,1,2]}]},"registrantHandle":{"type":"string","description":"Unique identifier that can be used to obtain contact information."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_CLAIM_APPROVED"]}]}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","claimedBy","proofSource","registrantHandle","type"]},{"type":"object","properties":{"networkId":{"type":"string","description":"CAIP2 Chain Id."},"finalized":{"type":"boolean","description":"Whether this even is finalized on-chain."},"txHash":{"type":"string","description":"Transaction hash."},"blockNumber":{"type":"string","description":"Block height from which the event was indexed."},"logIndex":{"type":"number","description":"Field specific for EVM chains. Index of a an even log in a block. Together with blockNumber and networkId it uniquely identifies an event."},"domaRecordAddress":{"type":"string","description":"Address of a Doma Record Smart Contract."},"name":{"type":"string","description":"Associated name."},"correlationId":{"type":"string","description":"Correlation ID. Used to associate events with each other. Events that are part of the same operation will have the same correlation ID."},"claimedBy":{"type":"string","description":"Wallet address that was used for claim. CAIP-10 format."},"proofSource":{"description":"Indicates the source of contacts information. \"registrantHandle\" is used as a unique identifier within this source. Following values are possible: \n0 - NONE. No contacts provided. Only used for EOIs. \n1 - REGISTRAR. Registrar has approved claim, and holds the contact information. \"registrantHandle\" holds internal registrar-supplied identifier. \n2 - DOMA. Doma has approved claim, and holds the contact information. \"registrantHandle\" holds contacts identifier in Doma API, that should be used with /registrant/{handle} API to obtain encrypted contact information.","allOf":[{"type":"number","enum":[0,1,2]}]},"registrantHandle":{"type":"string","description":"Unique identifier that can be used to obtain contact information."},"type":{"description":"Blockchain event type.","allOf":[{"type":"string","enum":["NAME_CLAIM_REJECTED"]}]}},"required":["networkId","finalized","blockNumber","domaRecordAddress","name","claimedBy","proofSource","registrantHandle","type"]},{"type":"object","properties":{"type":{"description":"Marketplace event type","allOf":[{"type":"string","enum":["NAME_TOKEN_LISTED"]}]},"tokenId":{"type":"string","description":"Token ID"},"tokenAddress":{"type":"string","description":"NFT contract address"},"orderbook":{"description":"Orderbook type","allOf":[{"type":"string","enum":["DOMA","OPENSEA"]}]},"orderId":{"type":"string","description":"Order ID"},"createdAt":{"type":"string","description":"Event creation timestamp","format":"date-time"},"startsAt":{"type":"string","description":"Start date of the listing. ISO8601 format.","format":"date-time"},"expiresAt":{"type":"string","description":"Expiration date of the listing. ISO8601 format.","format":"date-time"},"seller":{"type":"string","description":"Seller address"},"buyer":{"type":"string","description":"Buyer address if this is a private listing"},"payment":{"description":"Payment information","allOf":[{"type":"object","properties":{"price":{"type":"string","description":"Price in the smallest unit of the currency"},"tokenAddress":{"type":"string","description":"Token address used for payment"},"currencySymbol":{"type":"string","description":"Currency symbol"}},"required":["price","tokenAddress","currencySymbol"]}]}},"required":["type","tokenId","tokenAddress","orderbook","orderId","createdAt","startsAt","expiresAt","seller","payment"]},{"type":"object","properties":{"type":{"description":"Marketplace event type","allOf":[{"type":"string","enum":["NAME_TOKEN_OFFER_RECEIVED"]}]},"tokenId":{"type":"string","description":"Token ID"},"tokenAddress":{"type":"string","description":"NFT contract address"},"orderbook":{"description":"Orderbook type","allOf":[{"type":"string","enum":["DOMA","OPENSEA"]}]},"orderId":{"type":"string","description":"Order ID"},"createdAt":{"type":"string","description":"Event creation timestamp","format":"date-time"},"expiresAt":{"type":"string","description":"Expiration date of the offer. ISO8601 format.","format":"date-time"},"buyer":{"type":"string","description":"Buyer address"},"seller":{"type":"string","description":"Seller address"},"payment":{"description":"Payment information","allOf":[{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/23/properties/payment/allOf/0/properties"},"required":["price","tokenAddress","currencySymbol"]}]}},"required":["type","tokenId","tokenAddress","orderbook","orderId","createdAt","expiresAt","buyer","seller","payment"]},{"type":"object","properties":{"type":{"description":"Marketplace event type","allOf":[{"type":"string","enum":["NAME_TOKEN_LISTING_CANCELLED"]}]},"tokenId":{"type":"string","description":"Token ID"},"tokenAddress":{"type":"string","description":"NFT contract address"},"orderbook":{"description":"Orderbook type","allOf":[{"type":"string","enum":["DOMA","OPENSEA"]}]},"orderId":{"type":"string","description":"Order ID"},"createdAt":{"type":"string","description":"Event creation timestamp","format":"date-time"}},"required":["type","tokenId","tokenAddress","orderbook","orderId","createdAt"]},{"type":"object","properties":{"type":{"description":"Marketplace event type","allOf":[{"type":"string","enum":["NAME_TOKEN_OFFER_CANCELLED"]}]},"tokenId":{"type":"string","description":"Token ID"},"tokenAddress":{"type":"string","description":"NFT contract address"},"orderbook":{"description":"Orderbook type","allOf":[{"type":"string","enum":["DOMA","OPENSEA"]}]},"orderId":{"type":"string","description":"Order ID"},"createdAt":{"type":"string","description":"Event creation timestamp","format":"date-time"}},"required":["type","tokenId","tokenAddress","orderbook","orderId","createdAt"]},{"type":"object","properties":{"type":{"description":"Marketplace event type","allOf":[{"type":"string","enum":["NAME_TOKEN_PURCHASED"]}]},"tokenId":{"type":"string","description":"Token ID"},"tokenAddress":{"type":"string","description":"NFT contract address"},"orderbook":{"description":"Orderbook type","allOf":[{"type":"string","enum":["DOMA","OPENSEA"]}]},"orderId":{"type":"string","description":"Order ID"},"createdAt":{"type":"string","description":"Event creation timestamp","format":"date-time"},"purchasedAt":{"type":"string","description":"Purchase date. ISO8601 format.","format":"date-time"},"seller":{"type":"string","description":"Seller address"},"buyer":{"type":"string","description":"Buyer address"},"payment":{"description":"Payment information","allOf":[{"type":"object","properties":{"$ref":"#/paths/~1v1~1poll/get/responses/200/content/application~1json/schema/properties/events/items/properties/eventData/oneOf/23/properties/payment/allOf/0/properties"},"required":["price","tokenAddress","currencySymbol"]}]},"txHash":{"type":"object","description":"Transaction hash"}},"required":["type","tokenId","tokenAddress","orderbook","orderId","createdAt","purchasedAt","seller","buyer","payment"]}]}},"required":["id","type","eventData"]}},"lastId":{"type":"number","description":"Last returned event id. Should be used with `/poll/ack` API to acknowledge events receive."},"hasMoreEvents":{"type":"boolean","description":"If true, more events might be available. They could be retrieved by acknowledging the last event id, or by increasing the `limit`."}},"required":["events"]}}}},"400":{"description":"Bad Request. Invalid query parameters."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'EVENTS' permission."}},"summary":"Poll for new Doma Protocol events","tags":["Events Poll API"]}}}}
```

## Acknowledge received events

> Updates the last acknowledged event id for the client.

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/poll/ack/{lastEventId}":{"post":{"description":"Updates the last acknowledged event id for the client.","operationId":"PollApiController_acknowledgeEvent","parameters":[{"name":"lastEventId","required":false,"in":"path","description":"Last event id that was processed by the client.","schema":{"type":"integer"}}],"responses":{"200":{"description":""},"400":{"description":"Bad Request. Invalid event id."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'EVENTS' permission."}},"summary":"Acknowledge received events","tags":["Events Poll API"]}}}}
```

## Reset last acknowledged event

> Updates the last acknowledged event id for the client. Can be used to reset the polling state to re-consume events.

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/poll/reset/{eventId}":{"post":{"description":"Updates the last acknowledged event id for the client. Can be used to reset the polling state to re-consume events.","operationId":"PollApiController_resetLastAcknowledgedEventId","parameters":[{"name":"eventId","required":false,"in":"path","description":"Event id to reset the last acknowledged event id to.","schema":{"type":"integer"}}],"responses":{"200":{"description":""},"400":{"description":"Bad Request. Invalid event id."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'EVENTS' permission."}},"summary":"Reset last acknowledged event","tags":["Events Poll API"]}}}}
```



# Orderbook API

## Create Listing

> Create a fixed priced listing on a supported orderbook (OpenSea, Doma).

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/list":{"post":{"description":"Create a fixed priced listing on a supported orderbook (OpenSea, Doma).","operationId":"OrderbookApiController_createListing","parameters":[],"requestBody":{"required":true,"content":{"application/json":{"schema":{"type":"object","properties":{"orderbook":{"type":"string","description":"Orderbook identifier."},"chainId":{"type":"string","description":"Chain ID in CAIP-2 format.","pattern":"^[a-z0-9]+:[a-zA-Z0-9]+$"},"parameters":{"description":"Order parameters.","allOf":[{"type":"object","properties":{"offerer":{"type":"string","description":"Address of the offerer."},"zone":{"type":"string","description":"Zone address."},"orderType":{"type":"number","description":"Type of order.","enum":[0,1,2,3]},"startTime":{"type":"string","description":"Start time of the order (Unix timestamp as string)."},"endTime":{"type":"string","description":"End time of the order (Unix timestamp as string)."},"zoneHash":{"type":"string","description":"Zone hash."},"salt":{"type":"string","description":"Salt for the order."},"offer":{"description":"Array of offer items.","items":{"type":"array"},"type":"array"},"consideration":{"description":"Array of consideration items. Considerations must include following fee items: Doma Marketplace fee, Name Token Royalties, OpenSea Fees (only for OpenSea Orderbook).","items":{"type":"array"},"type":"array"},"totalOriginalConsiderationItems":{"type":"number","description":"Total number of original consideration items."},"conduitKey":{"type":"string","description":"Conduit key."},"counter":{"type":"string","description":"Counter for the order (as string)."}},"required":["offerer","zone","orderType","startTime","endTime","zoneHash","salt","offer","consideration","totalOriginalConsiderationItems","conduitKey","counter"]}]},"signature":{"type":"string","description":"Order signature."}},"required":["orderbook","chainId","parameters","signature"]}}}},"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"orderId":{"type":"string","description":"The unique identifier for the created order."}},"required":["orderId"]}}}},"400":{"description":"Bad Request. Invalid query parameters."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Create Listing","tags":["Orderbook API"]}}}}
```

## Create Offer

> Create an offer on a supported orderbook (OpenSea, Doma).

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/offer":{"post":{"description":"Create an offer on a supported orderbook (OpenSea, Doma).","operationId":"OrderbookApiController_createOffer","parameters":[],"requestBody":{"required":true,"content":{"application/json":{"schema":{"type":"object","properties":{"orderbook":{"type":"string","description":"Orderbook identifier."},"chainId":{"type":"string","description":"Chain ID in CAIP-2 format.","pattern":"^[a-z0-9]+:[a-zA-Z0-9]+$"},"parameters":{"description":"Order parameters.","allOf":[{"type":"object","properties":{"offerer":{"type":"string","description":"Address of the offerer."},"zone":{"type":"string","description":"Zone address."},"orderType":{"type":"number","description":"Type of order.","enum":[0,1,2,3]},"startTime":{"type":"string","description":"Start time of the order (Unix timestamp as string)."},"endTime":{"type":"string","description":"End time of the order (Unix timestamp as string)."},"zoneHash":{"type":"string","description":"Zone hash."},"salt":{"type":"string","description":"Salt for the order."},"offer":{"description":"Array of offer items.","items":{"type":"array"},"type":"array"},"consideration":{"description":"Array of consideration items. Considerations must include following fee items: Doma Marketplace fee, Name Token Royalties, OpenSea Fees (only for OpenSea Orderbook).","items":{"type":"array"},"type":"array"},"totalOriginalConsiderationItems":{"type":"number","description":"Total number of original consideration items."},"conduitKey":{"type":"string","description":"Conduit key."},"counter":{"type":"string","description":"Counter for the order (as string)."}},"required":["offerer","zone","orderType","startTime","endTime","zoneHash","salt","offer","consideration","totalOriginalConsiderationItems","conduitKey","counter"]}]},"signature":{"type":"string","description":"Order signature."}},"required":["orderbook","chainId","parameters","signature"]}}}},"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"orderId":{"type":"string","description":"The unique identifier for the created offer."}},"required":["orderId"]}}}},"400":{"description":"Bad Request. Invalid query parameters."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Create Offer","tags":["Orderbook API"]}}}}
```

## Get Listing fulfillment data

> Get listing fulfillment data by order id and buyer address.

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/listing/{orderId}/{buyer}":{"get":{"description":"Get listing fulfillment data by order id and buyer address.","operationId":"OrderbookApiController_getListingById","parameters":[{"name":"orderId","required":true,"in":"path","description":"The Order ID of the listing.","schema":{"type":"string"}},{"name":"buyer","required":true,"in":"path","description":"Buyer address, in native chain format.","schema":{"type":"string"}}],"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"parameters":{"description":"Order parameters.","allOf":[{"type":"object","properties":{"offerer":{"type":"string","description":"Address of the offerer."},"zone":{"type":"string","description":"Zone address."},"orderType":{"type":"number","description":"Type of order.","enum":[0,1,2,3]},"startTime":{"type":"string","description":"Start time of the order (Unix timestamp as string)."},"endTime":{"type":"string","description":"End time of the order (Unix timestamp as string)."},"zoneHash":{"type":"string","description":"Zone hash."},"salt":{"type":"string","description":"Salt for the order."},"offer":{"description":"Array of offer items.","items":{"type":"array"},"type":"array"},"consideration":{"description":"Array of consideration items. Considerations must include following fee items: Doma Marketplace fee, Name Token Royalties, OpenSea Fees (only for OpenSea Orderbook).","items":{"type":"array"},"type":"array"},"totalOriginalConsiderationItems":{"type":"number","description":"Total number of original consideration items."},"conduitKey":{"type":"string","description":"Conduit key."},"counter":{"type":"string","description":"Counter for the order (as string)."}},"required":["offerer","zone","orderType","startTime","endTime","zoneHash","salt","offer","consideration","totalOriginalConsiderationItems","conduitKey","counter"]}]},"signature":{"type":"string","description":"Order signature."}},"required":["parameters","signature"]}}}},"400":{"description":"Bad Request. Invalid query parameters."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Get Listing fulfillment data","tags":["Orderbook API"]}}}}
```

## Get Offer fulfillment data

> Get offer fulfillment data by order id and fulfiller (token owner) address.

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/offer/{orderId}/{fulfiller}":{"get":{"description":"Get offer fulfillment data by order id and fulfiller (token owner) address.","operationId":"OrderbookApiController_getOfferById","parameters":[{"name":"orderId","required":true,"in":"path","description":"The Order ID of the offer.","schema":{"type":"string"}},{"name":"fulfiller","required":true,"in":"path","description":"Fulfiller address, in native chain format. This is the address that owns the name token.","schema":{"type":"string"}}],"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"parameters":{"description":"Order parameters.","allOf":[{"type":"object","properties":{"offerer":{"type":"string","description":"Address of the offerer."},"zone":{"type":"string","description":"Zone address."},"orderType":{"type":"number","description":"Type of order.","enum":[0,1,2,3]},"startTime":{"type":"string","description":"Start time of the order (Unix timestamp as string)."},"endTime":{"type":"string","description":"End time of the order (Unix timestamp as string)."},"zoneHash":{"type":"string","description":"Zone hash."},"salt":{"type":"string","description":"Salt for the order."},"offer":{"description":"Array of offer items.","items":{"type":"array"},"type":"array"},"consideration":{"description":"Array of consideration items. Considerations must include following fee items: Doma Marketplace fee, Name Token Royalties, OpenSea Fees (only for OpenSea Orderbook).","items":{"type":"array"},"type":"array"},"totalOriginalConsiderationItems":{"type":"number","description":"Total number of original consideration items."},"conduitKey":{"type":"string","description":"Conduit key."},"counter":{"type":"string","description":"Counter for the order (as string)."}},"required":["offerer","zone","orderType","startTime","endTime","zoneHash","salt","offer","consideration","totalOriginalConsiderationItems","conduitKey","counter"]}]},"signature":{"type":"string","description":"Order signature."}},"required":["parameters","signature"]}}}},"400":{"description":"Bad Request. Invalid query parameters."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Get Offer fulfillment data","tags":["Orderbook API"]}}}}
```

## Cancel Listing

> Cancel a listing on a supported orderbook (OpenSea, Doma).

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/listing/cancel":{"post":{"description":"Cancel a listing on a supported orderbook (OpenSea, Doma).","operationId":"OrderbookApiController_cancelListing","parameters":[],"requestBody":{"required":true,"content":{"application/json":{"schema":{"type":"object","properties":{"orderId":{"type":"string","description":"The Order ID to cancel."},"signature":{"type":"string","description":"EIP-712 signature for cancel authorization."}},"required":["orderId","signature"]}}}},"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"orderId":{"type":"string","description":"The cancelled order ID."}},"required":["orderId"]}}}},"400":{"description":"Bad Request. Invalid signature or order not found."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Cancel Listing","tags":["Orderbook API"]}}}}
```

## Cancel Offer

> Cancel an offer on a supported orderbook (OpenSea, Doma).

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/offer/cancel":{"post":{"description":"Cancel an offer on a supported orderbook (OpenSea, Doma).","operationId":"OrderbookApiController_cancelOffer","parameters":[],"requestBody":{"required":true,"content":{"application/json":{"schema":{"type":"object","properties":{"orderId":{"type":"string","description":"The Order ID to cancel."},"signature":{"type":"string","description":"EIP-712 signature for cancel authorization."}},"required":["orderId","signature"]}}}},"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"orderId":{"type":"string","description":"The cancelled order ID."}},"required":["orderId"]}}}},"400":{"description":"Bad Request. Invalid signature or order not found."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Cancel Offer","tags":["Orderbook API"]}}}}
```

## Get orderbook fees

> Get marketplace fees for a specific orderbook and chain.

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/fee/{orderbook}/{chainId}/{contractAddress}":{"get":{"description":"Get marketplace fees for a specific orderbook and chain.","operationId":"OrderbookApiController_getOrderbookFee","parameters":[{"name":"orderbook","required":true,"in":"path","description":"The orderbook type","schema":{"type":"string"}},{"name":"chainId","required":true,"in":"path","description":"The chain ID in CAIP-2 format","schema":{"type":"string"}},{"name":"contractAddress","required":true,"in":"path","description":"The contract address of the token being listed or offered.","schema":{"type":"string"}}],"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"marketplaceFees":{"description":"Array of marketplace fees.","items":{"type":"array"},"type":"array"}},"required":["marketplaceFees"]}}}},"400":{"description":"Bad Request. Invalid path parameters."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Get orderbook fees","tags":["Orderbook API"]}}}}
```

## Get supported currencies

> Get all supported currency tokens for orderbook operations on a specific chain.

```json
{"openapi":"3.0.0","info":{"title":"Doma Registrar API","version":"1.0"},"servers":[{"url":"https://api-testnet.doma.xyz","name":"Doma Testnet API"}],"security":[{"Api-Key":[]}],"components":{"securitySchemes":{"Api-Key":{"type":"apiKey","in":"header","name":"Api-Key"}}},"paths":{"/v1/orderbook/currencies/{chainId}/{contractAddress}/{orderbook}":{"get":{"description":"Get all supported currency tokens for orderbook operations on a specific chain.","operationId":"OrderbookApiController_getSupportedCurrencies","parameters":[{"name":"chainId","required":true,"in":"path","description":"The chain ID in CAIP-2 format","schema":{"type":"string"}},{"name":"contractAddress","required":true,"in":"path","description":"The contract address of the token.","schema":{"type":"string"}},{"name":"orderbook","required":true,"in":"path","description":"The name of the orderbook.","schema":{"type":"string"}}],"responses":{"200":{"description":"","content":{"application/json":{"schema":{"type":"object","properties":{"currencies":{"description":"List of supported currency tokens for orderbook operations.","items":{"type":"array"},"type":"array"}},"required":["currencies"]}}}},"400":{"description":"Bad Request. Invalid chain ID format."},"401":{"description":"Unauthorized. API Key is missing or invalid."},"403":{"description":"Forbidden. API Key is missing 'ORDERBOOK' permission."}},"summary":"Get supported currencies","tags":["Orderbook API"]}}}}
```


# Doma Network Information

## Mainnet

_Coming Soon_

## Testnet

**Chain ID:** 97476

**Currency:** ETH

**Bridge:** [https://bridge-testnet.doma.xyz](https://bridge-testnet.doma.xyz)

**RPC Server Address:** [https://rpc-testnet.doma.xyz](https://rpc-testnet.doma.xyz/)

**Blockchain Explorer:** [https://explorer-testnet.doma.xyz](https://explorer-testnet.doma.xyz)

**Doma API endpoint:** [https://api-testnet.doma.xyz](https://api-testnet.doma.xyz/)

**Subgraph API endpoint:** [https://api-testnet.doma.xyz/graphql](https://api-testnet.doma.xyz/graphql)


# Deployed Smart Contracts

## Testnet Contracts

### Doma Testnet:

* Doma Record: [0xF6A92E0f8bEa4174297B0219d9d47fEe335f84f8](https://explorer-testnet.doma.xyz/address/0xF6A92E0f8bEa4174297B0219d9d47fEe335f84f8)
* Cross Chain Gateway: [0xCE1476C791ff195e462632bf9Eb22f3d3cA07388](https://explorer-testnet.doma.xyz/address/0xCE1476C791ff195e462632bf9Eb22f3d3cA07388)
* Forwarder: [0xf17beC16794e018E2F0453a1282c3DA3d121f410](https://explorer-testnet.doma.xyz/address/0xf17beC16794e018E2F0453a1282c3DA3d121f410)
* Ownership Token: [0x424bDf2E8a6F52Bd2c1C81D9437b0DC0309DF90f](https://explorer-testnet.doma.xyz/address/0x424bDf2E8a6F52Bd2c1C81D9437b0DC0309DF90f)
* Proxy Doma Record: [0xb1508299A01c02aC3B70c7A8B0B07105aaB29E99](https://explorer-testnet.doma.xyz/address/0xb1508299A01c02aC3B70c7A8B0B07105aaB29E99)

### Sepolia Testnet:

* Ownership Token: [0x9A374915648f1352827fFbf0A7bB5752b6995eB7](https://sepolia.etherscan.io/address/0x9A374915648f1352827fFbf0A7bB5752b6995eB7)
* Proxy Doma Record: [0xD9A0E86AACf2B01013728fcCa9F00093B9b4F3Ff](https://sepolia.etherscan.io/address/0xD9A0E86AACf2B01013728fcCa9F00093B9b4F3Ff)
* Cross Chain Gateway: [0xEC67EfB227218CCc3c7032a6507339E7B4D623Ad](https://sepolia.etherscan.io/address/0xEC67EfB227218CCc3c7032a6507339E7B4D623Ad)

### Base Sepolia Testnet

* Ownership Token: [0x2f45DfC5f4c9473fa72aBdFbd223d0979B265046](https://sepolia.basescan.org/address/0x2f45DfC5f4c9473fa72aBdFbd223d0979B265046)
* Proxy Doma Record: [0xa40aA710F0C77DF3De6CEe7493d1FfF3715D59Da](https://sepolia.basescan.org/address/0xa40aA710F0C77DF3De6CEe7493d1FfF3715D59Da)
* Cross Chain Gateway: [0xC721925DF8268B1d4a1673D481eB446B3EDaAAdE](https://sepolia.basescan.org/address/0xC721925DF8268B1d4a1673D481eB446B3EDaAAdE)

### Shibarium (Puppynet) Testnet

* Ownership Token: [0x55460792B2e3eDEbdF28f6C8766B7778Db7092A9](https://puppyscan.shib.io/address/0x55460792B2e3eDEbdF28f6C8766B7778Db7092A9)
* Proxy Doma Record: [0x8420729Dc9eBb5a30dBa8CEe1392F56bfc03b1F5](https://puppyscan.shib.io/address/0x8420729Dc9eBb5a30dBa8CEe1392F56bfc03b1F5)
* Cross Chain Gateway: [0x79e70acd155bFA071E57cA6a2f507d87d0e7B7f9](https://puppyscan.shib.io/address/0x79e70acd155bFA071E57cA6a2f507d87d0e7B7f9)

### Apechain Testnet

* Ownership Token: [0x63b7749B3b79B974904E0c684Ee589191fd807b4](https://curtis.explorer.caldera.xyz/address/0x63b7749B3b79B974904E0c684Ee589191fd807b4)
* Proxy Doma Record: [0x797293E811f9C5eFa1973004B581E46d1787F929](https://curtis.explorer.caldera.xyz/address/0x797293E811f9C5eFa1973004B581E46d1787F929)
* Cross Chain Gateway: [0xa483D7d32D7f5f2bd430CA9e61db275Eda72Fd23](https://curtis.explorer.caldera.xyz/address/0xa483D7d32D7f5f2bd430CA9e61db275Eda72Fd23)

### Solana Devnet

_Coming Soon_


# Supported TLDs

## Supported gTLDs

.academy\
.accountant\
.accountants\
.actor\
.adult\
.africa\
.agency\
.airforce\
.apartments\
.app\
.army\
.art\
.associates\
.attorney\
.auction\
.audio\
.author\
.auto\
.autos\
.baby\
.band\
.bar\
.bargains\
.beauty\
.beer\
.best\
.bet\
.bible\
.bid\
.bike\
.bingo\
.bio\
.biz\
.black\
.blackfriday\
.blog\
.blue\
.boo\
.book\
.boston\
.bot\
.boutique\
.box\
.broker\
.build\
.builders\
.business\
.buy\
.buzz\
.cab\
.cafe\
.call\
.cam\
.camera\
.camp\
.cancerresearch\
.capital\
.car\
.cards\
.care\
.career\
.careers\
.cars\
.casa\
.cash\
.casino\
.catering\
.catholic\
.center\
.ceo\
.cfd\
.channel\
.chat\
.cheap\
.christmas\
.church\
.circle\
.city\
.claims\
.cleaning\
.click\
.clinic\
.clothing\
.cloud\
.club\
.coach\
.codes\
.coffee\
.college\
.com\
.community\
.company\
.computer\
.condos\
.construction\
.consulting\
.contact\
.contractors\
.cooking\
.cool\
.country\
.coupon\
.coupons\
.courses\
.credit\
.creditcard\
.cricket\
.cruise\
.cruises\
.dad\
.dance\
.data\
.date\
.dating\
.day\
.deal\
.deals\
.degree\
.delivery\
.democrat\
.dental\
.dentist\
.design\
.dev\
.diamonds\
.diet\
.digital\
.direct\
.directory\
.discount\
.diy\
.docs\
.doctor\
.dog\
.domains\
.dot\
.download\
.earth\
.eat\
.education\
.email\
.energy\
.engineer\
.engineering\
.edeka\
.enterprises\
.equipment\
.estate\
.events\
.exchange\
.expert\
.exposed\
.express\
.fail\
.faith\
.family\
.fan\
.fans\
.farm\
.fashion\
.feedback\
.film\
.final\
.finance\
.financial\
.fish\
.fishing\
.fit\
.fitness\
.flights\
.florist\
.flowers\
.food\
.football\
.forsale\
.forum\
.foundation\
.free\
.fun\
.fund\
.furniture\
.fyi\
.gallery\
.game\
.games\
.garden\
.gay\
.gdn\
.gift\
.gifts\
.gives\
.glass\
.global\
.gmbh\
.gold\
.golf\
.gop\
.graphics\
.gripe\
.group\
.guide\
.guitars\
.guru\
.hair\
.haus\
.health\
.healthcare\
.help\
.here\
.hiphop\
.hiv\
.hockey\
.holdings\
.holiday\
.homes\
.horse\
.hospital\
.host\
.hosting\
.hot\
.house\
.how\
.industries\
.info\
.ing\
.ink\
.institute\
.insurance\
.insure\
.international\
.investments\
.jewelry\
.joy\
.kim\
.kitchen\
.land\
.lat\
.lawyer\
.lease\
.legal\
.lgbt\
.life\
.lifeinsurance\
.lighting\
.like\
.limited\
.limo\
.link\
.live\
.living\
.loan\
.loans\
.lol\
.lotto\
.love\
.ltd\
.makeup\
.management\
.map\
.market\
.marketing\
.markets\
.mba\
.med\
.media\
.meet\
.meme\
.memorial\
.men\
.menu\
.mobile\
.moda\
.moe\
.mom\
.money\
.monster\
.mortgage\
.motorcycles\
.mov\
.movie\
.navy\
.net\
.network\
.news\
.nexus\
.ninja\
.now\
.observer\
.one\
.onl\
.online\
.ooo\
.open\
.org\
.page\
.partners\
.parts\
.party\
.pay\
.pet\
.phone\
.photo\
.photography\
.photos\
.pics\
.pictures\
.pid\
.pin\
.pink\
.pizza\
.place\
.plumbing\
.plus\
.poker\
.press\
.pro\
.productions\
.prof\
.promo\
.properties\
.property\
.protection\
.pub\
.qpon\
.quebec\
.racing\
.read\
.realestate\
.realty\
.recipes\
.red\
.rehab\
.rent\
.rentals\
.repair\
.report\
.republican\
.rest\
.restaurant\
.review\
.reviews\
.rich\
.rip\
.rocks\
.rodeo\
.room\
.rugby\
.run\
.safe\
.sale\
.save\
.sbi\
.scholarships\
.school\
.science\
.search\
.secure\
.security\
.select\
.services\
.sexy\
.shoes\
.shop\
.shopping\
.show\
.singles\
.site\
.ski\
.skin\
.sky\
.soccer\
.social\
.software\
.solar\
.solutions\
.song\
.space\
.spreadbetting\
.spot\
.srl\
.store\
.studio\
.study\
.style\
.sucks\
.supplies\
.supply\
.support\
.surf\
.surgery\
.systems\
.talk\
.tattoo\
.tax\
.taxi\
.team\
.tech\
.technology\
.tennis\
.theater\
.theatre\
.tickets\
.tips\
.tires\
.today\
.tools\
.top\
.tours\
.town\
.toys\
.trade\
.trading\
.training\
.trust\
.tube\
.tunes\
.uconnect\
.university\
.uno\
.vacations\
.ventures\
.vet\
.video\
.villas\
.vip\
.vision\
.vodka\
.voting\
.voyage\
.wang\
.watch\
.watches\
.webcam\
.website\
.wedding\
.win\
.wine\
.work\
.works\
.world\
.wow\
.wtf\
.xyz\
.yachts\
.yoga\
.you

## Supported ccTLDs

.ac\
.ad\
.ag\
.ai\
.al\
.am\
.ar\
.as\
.az\
.bz\
.ca\
.cc\
.cd\
.co\
.cu\
.cv\
.de\
.dj\
.fm\
.ga\
.gg\
.io\
.il\
.in\
.is\
.it\
.kg\
.ky\
.la\
.ly\
.ma\
.md\
.me\
.mn\
.ms\
.mt\
.ne\
.nu\
.pa\
.pe\
.pn\
.pr\
.pw\
.re\
.rs\
.sc\
.sd\
.sh\
.sx\
.tf\
.tk\
.tm\
.tn\
.to\
.tv\
.ws\
.yt


# Doma Fractionalization

Doma fractionalization enables the conversion of domain NFTs into fungible tokens. This functionality allows domain investors to access liquidity while retaining ownership of their domains. It also enables crypto investors to gain partial ownership of valuable domains by holding the fractionalized fungible tokens.

## Overview

Below is an overview of the components that communicate with the Doma Fractionalization smart contract.

<figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FiDTg7J4Fj39aZpCDad3v%2FScreenshot%202025-06-26%20at%2012.03.01%E2%80%AFPM.png?alt=media&#x26;token=923a261d-0d65-440b-bfe1-8c4b1edaef6d" alt=""><figcaption></figcaption></figure>

* **Doma Fractionalization:** The core contract for domain fractionalization deployed on Doma Chain. By interacting with the smart contract, users can fractionalize and buy out domain ownership tokens, mint fractional tokens which are fungible, and exchange fractional tokens after a buyout. Additionally, the contract interacts with decentralized exchanges (DEXs) to fetch the prices of fractional tokens.
* **Fractional Token (**[**ERC-20**](https://eips.ethereum.org/EIPS/eip-20)**):** A fungible token contract for each fractionalized domain ownership token (NFT). These tokens can only be minted and burned by the Doma Fractionalization contract to prevent dilution. They can be bridged to other chains like Base and Solana. When minting tokens during the initial fractionalization, or when redeeming fractional tokens after a buyout, the user must bridge the domain ownership token or fractional token back to Doma Chain.
* **Bridged Fractional Token:** The fractional token bridged to chains other than Doma Chain. It enables trading of fractional tokens on a wider range of exchanges, thereby enhancing liquidity
* **Bridged USDC:** The stablecoin used to buy out the original ownership token or to redeem income by exchanging fractional tokens after a buyout.
* **DEX(s):** The DEX(s) provide a liquidity platform for users to swap to and from fractional tokens. They also serve as the price source for all fractional tokens used by the Doma Fractionalization contract.

For more information on the Doma Record and Domain Ownership Token, please refer to [this page](https://docs.doma.xyz/api-reference/doma-smart-contracts-api).

## Main Use Cases

### Fractionalize Domain NFTs

To obtain fractional tokens from a Domain Ownership Token (NFT), the user must fractionalize the NFT by interacting with the Doma Fractionalization smart contract. Upon fractionalization, the smart contract mints the corresponding fractional tokens and transfers them to a Doma-approved launchpad in a single transaction. The launchpad is responsible for raising funds and launching the fractional token on supported DEXs.

When minting the fractional tokens, the user specifies the total supply and other token metadata. A small portion of the supply is held by the Doma Fractionalization contract as a protocol fee.

After a domain NFT is fractionalized, anyone can buy out the NFT by paying the required buy out price. Once the NFT is reassigned to a new owner, it follows the standard Doma Protocol domain ownership rules.

To protect against price volatility, the original domain NFT owner may set a minimum buy out price in USDC. A buyer must pay a price that is greater than or equal to the minimum buy out price. The exact formula for determining the buy out price is covered in the next section.

### Buy Out Domain NFTs

Doma Fractionalization allows domain NFTs to remain tradable even after they have been fractionalized. This means that any user can buy out a fractionalized domain NFT by interacting with the Doma Fractionalization smart contract. Since a fractionalized domain NFT may have increased market value due to demand for its fractional tokens, the buyout price is defined as follows:

$$
Price_{buyout} = Max(MBP, FDMC)
$$

where MBP is short for the minimum buyout price set by the user when fractionalizing the domain NFT. FDMC is short for the fully diluted market cap, which is calculated by:

$$
FDMC_{token} = TotalSupply_{token} * Price_{token}
$$

Please note that the user performing the buy out may be different from the original NFT owner. In such cases, the Doma Protocol will initiate a process to update domain ownership records accordingly.

Once the domain NFT is bought out, the associated fractional tokens no longer represent ownership of the domain. However, holders of these tokens can still trade these tokens on exchanges, or redeem them for a portion of the buy out proceeds by interacting with the Doma Fractionalization smart contract (as explained in the next section).

### Exchange Fractional Tokens After Buying Out

When a domain NFT is bought out, the original fractional tokens no longer represent ownership of the domain. To protect the value of these tokens, the Doma Protocol allows holders to redeem them for USDC based on the buy out price of the domain:

$$
Price_{token} = \frac {Price_{buyout}}  {TotalSupply_{token}}
$$

After the buy out, the new domain owner may choose to re-fractionalize the domain by issuing a new set of fractional tokens through a separate ERC-20 contract. These new tokens are technically distinct and do not affect the value or redeemability of the original tokens.

## Doma Fractionalization Smart Contract

### Fractionalize Domain NFT

This function allows the owner of a domain NFT to fractionalize it by minting fungible fractional tokens. The tokens are sent to a Doma-approved launchpad, while a small percentage is reserved by the fractionalization contract as a protocol fee.

```solidity
/**
 * @notice Fractionalize domain ownership token (NFT) and mint fractional token for the domain NFT.
 * @param tokenId The token ID of the domain ownership token.
 * @param fractionalTokenInfo The structure that defines the fractional token information.
 * @param minimumBuyoutPrice The name of the fractional token.
 */
function fractionalizeOwnershipToken(
    uint256 tokenId,
    FractionalTokenInfo memory fractionalTokenInfo,
    uint256 minimumBuyoutPrice
) external

/**
 * @notice the fractional token information structure
 * @param name The name of the token
 * @param symbol The symbol of the token
 */
struct FractionalTokenInfo {
    string name;
    string symbol;
}
```

### Buy out Domain NFT

This function is called when a user wants to buy out a domain NFT by paying the buy out price in full.

```solidity
/**
 * @notice Buy out domain ownership token.
 * @param tokenId The ID of the token.
 */
function buyoutOwnershipToken(uint256 tokenId) external
```

### Exchange Fractional Token

This function allows holders of fractional tokens to swap them for USDC after the associated domain NFT has been bought out. Once exchanged, the fractional tokens are automatically burned by the fractionalization contract.

```solidity
/**
 * @notice Exchange the fractional token for USDC.
 * @param fractionalToken The addess of fractional token to be exchange from.
 * @param amount The amount of fractional token to exchange.
 */
function exchangeFractionalToken(
    address indexed fractionalToken,
    uint256 amount
) public;
```

### Get Domain NFT Buy Out Price

This function allows users who are interested in buying the fractionalized domain NFT to query the current buyout price, denominated in USDC.

```solidity
/**
 * @notice Get the buy out price of a domain ownership token.
 * @param tokenId The ID of the ownership token.
 */
function getOwnershipTokenBuyoutPrice(
    uint256 tokenId
) external view returns (uint256)
```

### Non-Standard Events

In addition to standard ERC-20 and ERC-721 events, custom events are emitted to track  fractionalization-related activities.

```solidity
/**
 * @notice Emitted when a domain NFT is fractionalized.
 * @param tokenAddress The address of domain NFT that has been fractionalized.
 * @param tokenId The ID of the domain NFT.
 * @param fractionalTokenAddress The address of the fractional token.
 * @param fractionalTokenInfo The fractional token information (e.g. name, symbol).
 * @param minimumBuyoutPrice The minimum buy out price set by the caller.
 * @param tokenizationVersion The version of the fractional token for the domain NFT.
 */
event NameTokenFractionalized(
    address indexed tokenAddress,
    uint256 indexed tokenId,
    address fractionalTokenAddress,
    FractionalTokenInfo fractionalTokenInfo,
    uint256 minimumBuyoutPrice,
    uint256 tokenizationVersion
);

/**
 * @notice Emitted when a domain NFT is brought out.
 * @param tokenAddress The address of the domain NFT that has been brought out.
 * @param tokenId The ID of the domain NFT.
 * @param fractionalTokenAddress The address of the fractional token.
 * @param buyoutPrice The buy out price in USDC that has been paid.
 * @param newOwner The new owner of the domain NFT.
 * @param tokenizationVersion The version of the fractional token for the domain NFT.
 */
event NameTokenBoughtOut(
    address indexed tokenAddress,
    uint256 indexed tokenId,
    address fractionalTokenAddress,
    uint256 buyoutPrice,
    address indexed newOwner,
    uint256 tokenizationVersion
);
```

# Building on Doma

This guide outlines the steps to start building on Doma Protocol:

1. Tokenize your first domain ([this guide will help](getting-started)).
2. Create API keys using [Doma Dashboard](https://dashboard-testnet.doma.xyz/account/developers) `Developers` section.
3. Get familiar with Doma APIs (choose the best one for your use case):
   1. [Doma Subgraph](api-reference/doma-multi-chain-subgraph) - easiest way to access Doma Protocol data.
   2. [Poll API](api-reference/poll-api) - if you need to react to events or build your own database.
   3. [Doma Marketplace](doma-marketplace) - if you want to trade tokenized domains.
   4. [Smart Contracts API](api-reference/doma-smart-contracts-api) - if you need low-level no-middlemen access to a protocol.
4. Join our Discord to ask questions, provide suggestions, or report bugs.



# How to tokenize a domain

This guides provides a step-by-step guide on how to use Doma Protocol for domain tokenization. [Testnet Registrar](https://testnet.d3.app/) is provided by D3 to test the protocol. However, registrar-specific steps can be performed on any registrar that supports the Doma Protocol (exact flow may vary between registrars).

1. Navigate to [https://testnet.d3.app](https://testnet.d3.app/) and Login/Register.
2.  Search for an `.io` name:\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FPXk1XGxlQwF56yTjvb0h%2Fimage.png?alt=media&#x26;token=e8ee8e1e-aaf2-4e52-9d1b-9f9b602a75a3" alt=""><figcaption></figcaption></figure>
3.  Add it to cart and purchase. 2 options for purchase are available:\


    1. Fiat. Any Stripe [test credit card](http://docs.stripe.com/testing#cards) can be used, no real money required. For example, `4242424242424242`.
    2. Crypto. Testnet tokens on a supported payment chain are required.

    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2F1R6FCMNg8CWZzZN0EZ7C%2Fimage.png?alt=media&#x26;token=7b82d814-b3cb-4b8b-b39b-90b3a294dcc2" alt=""><figcaption></figcaption></figure>
4.  Once the purchase is completed, navigate to a portfolio and tokenize a domain:

    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FmtBXbQ6HFTt18EPTLoos%2Fimage.png?alt=media&#x26;token=cf363298-db7c-4158-afb0-2398f8c5cf61" alt=""><figcaption></figcaption></figure>
5.  Choose a target chain for tokenization:\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FpWoWvOK0rygu58NbQBYv%2Fimage.png?alt=media&#x26;token=a18f868b-026f-4b70-8e26-662afa8d52b6" alt=""><figcaption></figcaption></figure>
6.  Sign transaction using your wallet to confirm tokenization. You might need to connect your wallet, if you registered without it. This will initiate tokenization process:

    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FXBZdZyh1xjyadWFUOCdu%2Fimage.png?alt=media&#x26;token=8a44484a-cec0-4d99-937b-08ae6c70d77e" alt=""><figcaption></figcaption></figure>
7.  Tokenization process might take several minutes. Once it's tokenized, clicking on `Tokenized` link will show token on blockchain explorer.\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FoUKsEJxappbiHMyUxazN%2Fimage.png?alt=media&#x26;token=0963caac-bf66-4310-a293-ef51299148df" alt=""><figcaption></figcaption></figure>

    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FeL2vhIKgetsU3CQzKlQu%2Fimage.png?alt=media&#x26;token=94cec002-0739-4e82-9d3e-48c629a5ca21" alt=""><figcaption></figcaption></figure>
8.  Once name it's tokenized, it can be managed on [Doma Dashboard](https://dashboard-testnet.doma.xyz/), which shows tokenized names from all registrars on Doma Protocol. First of all, login into dashboard using your email address.\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FX09sVeX0qAYYENxBCNWB%2Fimage.png?alt=media&#x26;token=98f0fa01-82b3-41ce-b8a6-1acac9905aa4" alt=""><figcaption></figcaption></figure>
9.  Link wallet that has been used for tokenization on Step 6.\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FJ5rglRBee4cUCK9hHIKA%2Fimage.png?alt=media&#x26;token=d90cc0e2-e325-4f15-ab81-d78cd27f6662" alt=""><figcaption></figcaption></figure>
10. After wallet is linked, tokenized domain will be visible in portfolio:\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FlFEwhlo3RjLclKkO6B1D%2Fimage.png?alt=media&#x26;token=c4b8d8d6-72db-4226-a162-cdd59f31586f" alt=""><figcaption></figcaption></figure>

### (Optional) Bridge Name Token to another chain

Name token can be moved to another chain using Doma Dashboard. This is useful to access liquidity or apps that are available only on one of the supported chains.

1.  Select a domain you want to bridge and click a "Bridge" button.\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2Fr49vWAFhEeJCVh2z3CG2%2Fimage.png?alt=media&#x26;token=95b3bb47-6b8e-4bb1-8c44-1522e47b7f9d" alt=""><figcaption></figcaption></figure>
2.  Select target chain and wallet address\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2Fts2Q5ilGjOpuNRa2mlWd%2Fimage.png?alt=media&#x26;token=6f6638df-424b-4cad-afec-77c1a6ada974" alt=""><figcaption></figcaption></figure>
3.  Confirm bridge and wait for it to complete. "Bridge In-progress" status will be displayed:\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FdlIw6aQ0TC6rEoj4Xgw1%2Fimage.png?alt=media&#x26;token=1f11f0a2-b6ff-423c-98db-693f585bef36" alt=""><figcaption></figcaption></figure>

### (Optional) Claim Domain after transferring

When name token is transferred on-chain, Domain is put into a temporary custody until a new owner can provide their contacts information. Process of providing this contact information is called a Domain Claim, and is required for obtaining control over a domain on a Registrar app.

{% hint style="info" %}
To trigger a claim process, simply transfer NFT to another wallet. This can be done manually, or by listing/buying on some NFT marketplace (like OpenSea or MagicEden).
{% endhint %}

1.  Make sure you have an account on a Registrar app, that's tied to your Doma Dashboard user account email.\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2Fch2ifF4m7ssPAPa5CxzK%2Fimage.png?alt=media&#x26;token=8e9dfca4-6e9b-41bd-90e2-345b79379e7d" alt=""><figcaption></figcaption></figure>
2.  Find a domain you want to claim in Portfolio and click a "Claim" button.\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2Fdx6DxaOWXQPcKm2ux4mX%2Fimage.png?alt=media&#x26;token=0be6e5a0-1ec5-4049-92f5-c1894f3f82b2" alt=""><figcaption></figcaption></figure>
3.  Provide your contacts information and sign a transaction.\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2FnRo1OcRscLrK78q9AT33%2Fimage.png?alt=media&#x26;token=ff55d1ac-72c4-4042-b8aa-27ce66af7969" alt=""><figcaption></figcaption></figure>
4.  Wait for the claim request be approved or rejected by a registrar. While in progress, "Claim Requested" status is displayed:\


    <figure><img src="https://3605822629-files.gitbook.io/~/files/v0/b/gitbook-x-prod.appspot.com/o/spaces%2Fte9OGCgBObOj1vn0919Q%2Fuploads%2F4aJ41bhjFJETwcXs7Mc9%2Fimage.png?alt=media&#x26;token=c47f2b67-9094-4b70-be72-a59e397f101a" alt=""><figcaption></figcaption></figure>







