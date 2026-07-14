// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title MouRegistry
 * @dev A simple smart contract to anchor SHA-256 hashes of finalized MOUs.
 * Provides a decentralized Proof of Existence.
 */
contract MouRegistry {
    address public owner;

    // Event emitted whenever a new MOU hash is anchored
    event MOUAnchored(string mouId, string sha256Hash, uint256 timestamp);

    // Mapping to store anchored hashes (mouId => hash)
    // In a production system, we might just rely on the emitted events to save gas,
    // but storing it explicitly allows for easy on-chain querying.
    mapping(string => string) public mouHashes;

    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner (relayer) can anchor hashes");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @dev Anchors the final hash of an MOU to the blockchain.
     * @param mouId The unique identifier of the MOU from the central database.
     * @param sha256Hash The cryptographic hash of the finalized MOU payload.
     */
    function anchorMOU(string calldata mouId, string calldata sha256Hash) external onlyOwner {
        require(bytes(mouHashes[mouId]).length == 0, "MOU already anchored");
        
        mouHashes[mouId] = sha256Hash;
        
        emit MOUAnchored(mouId, sha256Hash, block.timestamp);
    }
}
