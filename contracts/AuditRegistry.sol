// SPDX-License-Identifier: MIT
pragma solidity >=0.8.24 <0.10.0;

/**
 * @title UnlinkedAuditRegistry
 * @notice Minimal on-chain anchor for Unlinked Privacy Audit Certificate hashes on BNB Smart Chain.
 */
contract UnlinkedAuditRegistry {
    struct AnchorRecord {
        address reporter;
        bytes32 contentHash;
        string certificateId;
        bool mixnetVerified;
        uint256 anchoredAt;
    }

    mapping(bytes32 => AnchorRecord) public records;
    uint256 public totalAnchors;

    event AuditAnchored(
        bytes32 indexed contentHash,
        address indexed reporter,
        string certificateId,
        bool mixnetVerified,
        uint256 anchoredAt
    );

    function anchorCertificate(
        bytes32 contentHash,
        string calldata certificateId,
        bool mixnetVerified
    ) external {
        require(contentHash != bytes32(0), "Invalid contentHash");
        require(records[contentHash].anchoredAt == 0, "Already anchored");

        records[contentHash] = AnchorRecord({
            reporter: msg.sender,
            contentHash: contentHash,
            certificateId: certificateId,
            mixnetVerified: mixnetVerified,
            anchoredAt: block.timestamp
        });

        totalAnchors += 1;

        emit AuditAnchored(
            contentHash,
            msg.sender,
            certificateId,
            mixnetVerified,
            block.timestamp
        );
    }

    function isAnchored(bytes32 contentHash) external view returns (bool) {
        return records[contentHash].anchoredAt != 0;
    }
}
